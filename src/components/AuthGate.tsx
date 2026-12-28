"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, KeyRound, Lock, LogIn, Mail, UserPlus } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { BrandLogo } from "./BrandLogo";

export type AuthMode = "login" | "signup" | "forgot" | "reset";

const LOGIN_GUARD_KEY = "traco_psi_login_guard_v1";
const WARN_AFTER_ATTEMPTS = 3;
const LOCK_AFTER_ATTEMPTS = 5;
const LOCK_DURATION_MS = 5 * 60 * 1000; // 5 minutos

interface LoginGuardState {
  attempts: number;
  lockedUntil: number | null;
}

function readLoginGuard(): LoginGuardState {
  if (typeof window === "undefined") return { attempts: 0, lockedUntil: null };
  try {
    const raw = window.localStorage.getItem(LOGIN_GUARD_KEY);
    if (!raw) return { attempts: 0, lockedUntil: null };
    const parsed = JSON.parse(raw) as Partial<LoginGuardState>;
    const attempts =
      typeof parsed.attempts === "number" && Number.isFinite(parsed.attempts)
        ? Math.max(0, Math.floor(parsed.attempts))
        : 0;
    const lockedUntil =
      typeof parsed.lockedUntil === "number" && Number.isFinite(parsed.lockedUntil)
        ? parsed.lockedUntil
        : null;
    if (lockedUntil && lockedUntil <= Date.now()) {
      window.localStorage.removeItem(LOGIN_GUARD_KEY);
      return { attempts: 0, lockedUntil: null };
    }
    return { attempts, lockedUntil };
  } catch {
    return { attempts: 0, lockedUntil: null };
  }
}

function writeLoginGuard(state: LoginGuardState) {
  if (typeof window === "undefined") return;
  try {
    if (state.attempts === 0 && !state.lockedUntil) {
      window.localStorage.removeItem(LOGIN_GUARD_KEY);
    } else {
      window.localStorage.setItem(LOGIN_GUARD_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

interface AuthGateProps {
  initialMode?: AuthMode;
  variant?: "light" | "dark";
  onAuthenticated: () => void;
  onContinueLocal: () => void;
  onResetDone?: () => void;
}

export function AuthGate({
  initialMode = "login",
  variant = "light",
  onAuthenticated,
  onContinueLocal,
  onResetDone,
}: AuthGateProps) {
  const isDark = variant === "dark";
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guard, setGuard] = useState<LoginGuardState>({
    attempts: 0,
    lockedUntil: null,
  });
  const [now, setNow] = useState(() => Date.now());

  const client = getSupabaseClient();

  useEffect(() => {
    setGuard(readLoginGuard());
  }, []);

  const remainingMs =
    guard.lockedUntil && guard.lockedUntil > now ? guard.lockedUntil - now : 0;
  const isLocked = mode === "login" && remainingMs > 0;

  useEffect(() => {
    if (!guard.lockedUntil || guard.lockedUntil <= Date.now()) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (guard.lockedUntil && current >= guard.lockedUntil) {
        const cleared = { attempts: 0, lockedUntil: null };
        setGuard(cleared);
        writeLoginGuard(cleared);
        setError(null);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [guard.lockedUntil]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setMessage(null);
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    if (mode === "login") {
      const currentGuard = readLoginGuard();
      if (currentGuard.lockedUntil && currentGuard.lockedUntil > Date.now()) {
        setGuard(currentGuard);
        setNow(Date.now());
        setError(
          `Muitas tentativas incorretas. Aguarde ${formatCountdown(
            currentGuard.lockedUntil - Date.now()
          )} para tentar novamente.`
        );
        return;
      }
    }
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === "login") {
        const { error: signInError } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          const nextAttempts = readLoginGuard().attempts + 1;
          const lockedUntil =
            nextAttempts >= LOCK_AFTER_ATTEMPTS
              ? Date.now() + LOCK_DURATION_MS
              : null;
          const nextState: LoginGuardState = {
            attempts: nextAttempts,
            lockedUntil,
          };
          setGuard(nextState);
          setNow(Date.now());
          writeLoginGuard(nextState);
          if (lockedUntil) {
            setError(
              `Você errou a senha ${LOCK_AFTER_ATTEMPTS} vezes. Por segurança, o login foi bloqueado por 5 minutos.`
            );
            return;
          }
          throw signInError;
        }
        const cleared = { attempts: 0, lockedUntil: null };
        setGuard(cleared);
        writeLoginGuard(cleared);
        onAuthenticated();
      } else if (mode === "signup") {
        if (password !== confirmPassword) {
          setError("As duas senhas não coincidem. Verifique e tente novamente.");
          setLoading(false);
          return;
        }
        const { data, error: signUpError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo:
              typeof window !== "undefined" ? window.location.origin : undefined,
          },
        });
        if (signUpError) throw signUpError;

        if (data.user?.identities && data.user.identities.length === 0) {
          setError(
            "Esse e-mail já pode ter uma conta — tente entrar ou use 'Esqueci minha senha'."
          );
          setLoading(false);
          return;
        }

        setMessage(
          "Conta criada! Se a confirmação por e-mail estiver ativada no Supabase, confirme na sua caixa de entrada e faça login."
        );
        setMode("login");
        setPassword("");
        setConfirmPassword("");
      } else if (mode === "forgot") {
        const { error: resetError } = await client.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo:
              typeof window !== "undefined" ? window.location.origin : undefined,
          }
        );
        if (resetError) throw resetError;
        setMessage(
          "Se esse e-mail estiver cadastrado, enviamos um link para redefinir sua senha. Confira sua caixa de entrada e o spam."
        );
      } else if (mode === "reset") {
        if (password !== confirmPassword) {
          setError("As duas senhas não coincidem. Verifique e tente novamente.");
          setLoading(false);
          return;
        }
        const { error: updateError } = await client.auth.updateUser({
          password,
        });
        if (updateError) throw updateError;
        setMessage("Senha atualizada com sucesso! Entrando na sua conta...");
        setPassword("");
        setConfirmPassword("");
        if (onResetDone) {
          onResetDone();
        } else {
          onAuthenticated();
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível concluir a solicitação. Tente novamente."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div
        className={`w-full max-w-md animate-fade-slide rounded-3xl border p-7 shadow-xl backdrop-blur sm:p-8 ${
          isDark
            ? "border-[#2F4F64] bg-[#182A36]/95 shadow-black/30"
            : "border-areia-border bg-white/95 shadow-petroleo-600/5"
        }`}
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo size="lg" />
          <h1 className="mt-4 inline-flex items-baseline gap-1.5 font-script font-semibold leading-none tracking-tight">
            <span
              className={`text-5xl ${
                isDark ? "text-marfim" : "text-petroleo-600"
              }`}
            >
              Traço
            </span>
            <span className="translate-y-1.5 text-3xl text-terracota-500">
              Psi
            </span>
          </h1>
          <p
            className={`mt-2 max-w-xs text-sm ${
              isDark ? "text-[#A9BCC8]" : "text-slate-600"
            }`}
          >
            {mode === "forgot"
              ? "Informe seu e-mail para receber o link de recuperação de senha."
              : mode === "reset"
                ? "Escolha uma nova senha segura para acessar sua conta."
                : isDark
                  ? "Acesso restrito ao Centro de Operações."
                  : "Cuidado, prontuários e gestão simples para a clínica psi."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode !== "reset" && (
            <div>
              <label
                className={`mb-1 block text-xs font-semibold ${
                  isDark ? "text-[#C8C2B4]" : "text-slate-700"
                }`}
              >
                E-mail
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className={`w-full rounded-2xl border px-4 py-3 text-sm transition focus:outline-none ${
                  isDark
                    ? "border-[#2F4F64] bg-[#111E27] text-marfim placeholder:text-[#668193] focus:border-salvia-500"
                    : "border-areia-border bg-marfim/60 text-petroleo-600 focus:border-petroleo-500 focus:bg-white"
                }`}
              />
            </div>
          )}

          {mode !== "forgot" && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  className={`text-xs font-semibold ${
                    isDark ? "text-[#C8C2B4]" : "text-slate-700"
                  }`}
                >
                  {mode === "reset" ? "Nova senha" : "Senha"}
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className={`text-[11px] font-medium hover:underline ${
                      isDark ? "text-[#9EC4B2]" : "text-petroleo-600"
                    }`}
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                disabled={isLocked}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLocked ? "Bloqueado temporariamente" : "Mínimo 6 caracteres"}
                className={`w-full rounded-2xl border px-4 py-3 text-sm transition focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                  isDark
                    ? "border-[#2F4F64] bg-[#111E27] text-marfim placeholder:text-[#668193] focus:border-salvia-500"
                    : "border-areia-border bg-marfim/60 text-petroleo-600 focus:border-petroleo-500 focus:bg-white"
                }`}
              />
            </div>
          )}

          {(mode === "signup" || mode === "reset") && (
            <div>
              <label
                className={`mb-1 block text-xs font-semibold ${
                  isDark ? "text-[#C8C2B4]" : "text-slate-700"
                }`}
              >
                Confirmar senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha"
                className={`w-full rounded-2xl border px-4 py-3 text-sm transition focus:outline-none ${
                  isDark
                    ? "border-[#2F4F64] bg-[#111E27] text-marfim placeholder:text-[#668193] focus:border-salvia-500"
                    : "border-areia-border bg-marfim/60 text-petroleo-600 focus:border-petroleo-500 focus:bg-white"
                }`}
              />
            </div>
          )}

          {mode === "login" && isLocked && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>
                Muitas tentativas incorretas ({LOCK_AFTER_ATTEMPTS}/{LOCK_AFTER_ATTEMPTS}). Aguarde{" "}
                <strong className="font-mono">{formatCountdown(remainingMs)}</strong>{" "}
                para tentar novamente ou use{" "}
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="font-semibold underline"
                >
                  Esqueci minha senha
                </button>
                .
              </span>
            </div>
          )}

          {mode === "login" &&
            !isLocked &&
            guard.attempts >= WARN_AFTER_ATTEMPTS && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Atenção: {guard.attempts} tentativas incorretas. Restam{" "}
                  <strong>{LOCK_AFTER_ATTEMPTS - guard.attempts}</strong>{" "}
                  {LOCK_AFTER_ATTEMPTS - guard.attempts === 1
                    ? "tentativa"
                    : "tentativas"}{" "}
                  antes do bloqueio de 5 minutos.
                </span>
              </div>
            )}

          {error && !isLocked && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || isLocked}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-petroleo-600/15 transition hover:bg-petroleo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mode === "login" && (
              <>
                {isLocked ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                {isLocked
                  ? `Bloqueado (${formatCountdown(remainingMs)})`
                  : loading
                    ? "Entrando..."
                    : "Entrar na minha conta"}
              </>
            )}
            {mode === "signup" && (
              <>
                <UserPlus className="h-4 w-4" />
                {loading ? "Criando..." : "Criar conta gratuita"}
              </>
            )}
            {mode === "forgot" && (
              <>
                <Mail className="h-4 w-4" />
                {loading ? "Enviando..." : "Enviar link de recuperação"}
              </>
            )}
            {mode === "reset" && (
              <>
                <KeyRound className="h-4 w-4" />
                {loading ? "Salvando..." : "Salvar nova senha"}
              </>
            )}
          </button>
        </form>

        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 text-center">
          {mode === "login" && (
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Ainda não tem conta? Criar nova conta
            </button>
          )}

          {(mode === "signup" || mode === "forgot" || mode === "reset") && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Voltar para o login
            </button>
          )}

          <p className="pt-1 text-[11px] text-slate-400">
            <Link href="/privacidade" className="hover:text-slate-600 hover:underline">
              Privacidade (LGPD)
            </Link>{" "}
            ·{" "}
            <Link href="/termos" className="hover:text-slate-600 hover:underline">
              Termos de Uso
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
