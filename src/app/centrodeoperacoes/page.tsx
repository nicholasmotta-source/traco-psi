"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ClipboardList,
  MessageSquarePlus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { AuthGate } from "@/components/AuthGate";
import { BrandLogo } from "@/components/BrandLogo";

const OWNER_EMAIL = "nicholas.motta@gmail.com";

interface AdminStats {
  total_users: number;
  total_workspaces: number;
  active_7d: number;
  active_30d: number;
  feedback_new: number;
  questionario_total: number;
}

interface FeedbackRow {
  id: string;
  user_email: string | null;
  category: "melhoria" | "suporte" | "bug" | "outro";
  message: string;
  status: "novo" | "em_analise" | "resolvido";
  created_at: string;
}

interface QuestionnaireRow {
  id: string;
  nome: string | null;
  dispositivo: string | null;
  cobranca: string[];
  faltas: string | null;
  recibos: string | null;
  anotacoes: string | null;
  agenda: string[];
  maior_dor: string | null;
  created_at: string;
}

interface AdminRow {
  email: string;
  created_at: string;
}

export default function CentroDeOperacoesPage() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState<"recados" | "questionario" | "admins">("recados");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([]);
  const [responses, setResponses] = useState<QuestionnaireRow[]>([]);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) return;
    setLoading(true);
    setError(null);
    try {
      const [statsRes, fbRes, qRes, admRes] = await Promise.all([
        client.rpc("psico_admin_stats"),
        client
          .from("psico_feedback")
          .select("*")
          .order("created_at", { ascending: false }),
        client
          .from("psico_questionario_respostas")
          .select("*")
          .order("created_at", { ascending: false }),
        client
          .from("psico_admins")
          .select("email, created_at")
          .order("created_at", { ascending: true }),
      ]);
      if (statsRes.error) throw statsRes.error;
      if (fbRes.error) throw fbRes.error;
      if (qRes.error) throw qRes.error;
      if (admRes.error) throw admRes.error;
      setStats(statsRes.data as AdminStats);
      setFeedbacks((fbRes.data || []) as FeedbackRow[]);
      setResponses((qRes.data || []) as QuestionnaireRow[]);
      setAdmins((admRes.data || []) as AdminRow[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao carregar dados admin."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const checkSessionAndAccess = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setReady(true);
      return;
    }
    const { data } = await client.auth.getSession();
    const user = data.session?.user;
    setUserId(user?.id || null);
    setUserEmail(user?.email || null);
    if (user) {
      const { data: allowed } = await client.rpc("psico_is_admin");
      const ok = Boolean(allowed);
      setIsAdmin(ok);
      if (ok) {
        await loadAll();
      }
    } else {
      setIsAdmin(false);
    }
    setReady(true);
  }, [loadAll]);

  useEffect(() => {
    checkSessionAndAccess();
  }, [checkSessionAndAccess]);

  const handleStatusChange = async (
    id: string,
    status: FeedbackRow["status"]
  ) => {
    const client = getSupabaseClient();
    if (!client) return;
    const { error: upErr } = await client
      .from("psico_feedback")
      .update({ status })
      .eq("id", id);
    if (!upErr) loadAll();
  };

  const handleDeleteFeedback = async (id: string) => {
    const client = getSupabaseClient();
    if (!client) return;
    const { error: delErr } = await client
      .from("psico_feedback")
      .delete()
      .eq("id", id);
    if (!delErr) loadAll();
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newAdminEmail.trim().toLowerCase();
    if (!clean || !userId) return;
    const client = getSupabaseClient();
    if (!client) return;
    setAdminMsg(null);
    const { error: insErr } = await client
      .from("psico_admins")
      .insert({ email: clean, added_by: userId });
    if (insErr) {
      setAdminMsg(insErr.message);
      return;
    }
    setNewAdminEmail("");
    setAdminMsg(`E-mail ${clean} autorizado como administrador.`);
    loadAll();
  };

  const handleRemoveAdmin = async (email: string) => {
    const client = getSupabaseClient();
    if (!client) return;
    setAdminMsg(null);
    const { error: delErr } = await client
      .from("psico_admins")
      .delete()
      .eq("email", email);
    if (delErr) {
      setAdminMsg(delErr.message);
      return;
    }
    setAdminMsg(`Acesso de ${email} removido.`);
    loadAll();
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#111E27]">
        <BrandLogo size="lg" />
      </div>
    );
  }

  if (!userId) {
    return (
      <AuthGate
        variant="dark"
        onAuthenticated={checkSessionAndAccess}
        onContinueLocal={() => {
          window.location.href = "/";
        }}
      />
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#111E27] p-4">
        <div className="max-w-md rounded-3xl border border-[#2F4F64] bg-[#182A36] p-8 text-center shadow-2xl">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-terracota-500" />
          <h1 className="font-display text-2xl font-semibold text-marfim">
            Acesso restrito
          </h1>
          <p className="mt-2 text-sm text-[#C8C2B4]">
            Esta área é exclusiva dos e-mails autorizados no Traço Psi.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-petroleo-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-petroleo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao app
          </Link>
        </div>
      </main>
    );
  }

  const categoryBadge: Record<FeedbackRow["category"], string> = {
    melhoria: "bg-salvia-500/20 text-[#9EC4B2] border border-salvia-500/30",
    suporte: "bg-petroleo-500/30 text-[#B8D4E8] border border-petroleo-500/40",
    bug: "bg-terracota-500/20 text-[#F2B199] border border-terracota-500/35",
    outro: "bg-white/10 text-[#C8C2B4] border border-white/10",
  };

  return (
    <div
      className="min-h-screen bg-[#111E27] pb-12 text-marfim"
      style={{
        backgroundImage:
          "radial-gradient(circle at 12% 8%, rgba(109, 140, 126, 0.14), transparent 36%), radial-gradient(circle at 88% 12%, rgba(201, 125, 96, 0.12), transparent 34%)",
      }}
    >
      <header className="sticky top-0 z-30 border-b border-[#29475A]/80 bg-[#111E27]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <p className="inline-flex items-baseline gap-1 font-script leading-none">
                <span className="text-2xl font-semibold text-marfim">
                  Traço
                </span>
                <span className="translate-y-0.5 text-lg font-semibold text-terracota-500">
                  Psi
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#9BB0BE]">
                Operações · {userEmail}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2F4F64] bg-[#182A36] px-3 py-2 text-xs font-semibold text-marfim transition hover:bg-[#1F3746]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-salvia-500 ${loading ? "animate-spin" : ""}`}
              />
              Atualizar
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-terracota-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-terracota-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao app
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-salvia-500/30 bg-salvia-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#9EC4B2]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Área administrativa
          </span>
          <h1 className="mt-2 font-display text-3xl font-semibold text-marfim">
            Centro de Operações
          </h1>
          <p className="mt-1 text-sm text-[#A9BCC8]">
            Métricas gerais de uso (sem acesso aos dados clínicos de pacientes).
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border border-terracota-500/40 bg-terracota-500/15 p-4 text-sm text-[#F2B199]">
            {error}
          </div>
        )}

        {/* KPIs Dark */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-3xl border border-[#2F4F64] bg-[#182A36]/95 p-4 shadow-lg shadow-black/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#9EC4B2]">
                Total de usuários
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-salvia-500/20 text-[#9EC4B2]">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-marfim">
              {stats?.total_users ?? "—"}
            </p>
          </div>

          <div className="rounded-3xl border border-[#2F4F64] bg-[#182A36]/95 p-4 shadow-lg shadow-black/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#9EC4B2]">
                Ativos (7 dias)
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-salvia-500/20 text-[#9EC4B2]">
                <Activity className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-marfim">
              {stats?.active_7d ?? "—"}
            </p>
          </div>

          <div className="rounded-3xl border border-[#2F4F64] bg-[#182A36]/95 p-4 shadow-lg shadow-black/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#B8D4E8]">
                Ativos (30 dias)
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-petroleo-500/35 text-[#B8D4E8]">
                <Activity className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-marfim">
              {stats?.active_30d ?? "—"}
            </p>
          </div>

          <div className="rounded-3xl border border-terracota-500/35 bg-[#1E2B35] p-4 shadow-lg shadow-black/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#F2B199]">
                Recados novos
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-terracota-500/20 text-[#F2B199]">
                <MessageSquarePlus className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-marfim">
              {stats?.feedback_new ?? "—"}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-[#2F4F64] bg-[#182A36] p-1 shadow-md">
          <button
            onClick={() => setTab("recados")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "recados"
                ? "bg-terracota-500 text-white shadow-sm"
                : "text-[#A9BCC8] hover:bg-white/5 hover:text-marfim"
            }`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            Recados ({feedbacks.length})
          </button>
          <button
            onClick={() => setTab("questionario")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "questionario"
                ? "bg-salvia-500 text-white shadow-sm"
                : "text-[#A9BCC8] hover:bg-white/5 hover:text-marfim"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Questionário ({responses.length})
          </button>
          <button
            onClick={() => setTab("admins")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "admins"
                ? "bg-petroleo-500 text-white shadow-sm"
                : "text-[#A9BCC8] hover:bg-white/5 hover:text-marfim"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admins ({admins.length})
          </button>
        </div>

        {tab === "recados" && (
          <div className="space-y-3">
            {feedbacks.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#2F4F64] bg-[#182A36]/70 p-8 text-center text-sm text-[#9BB0BE]">
                Nenhum recado de melhoria ou suporte recebido ainda.
              </div>
            ) : (
              feedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-3xl border border-[#2F4F64] bg-[#182A36] p-5 shadow-lg shadow-black/15"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${categoryBadge[fb.category]}`}
                      >
                        {fb.category}
                      </span>
                      <span className="text-xs font-medium text-[#C8C2B4]">
                        {fb.user_email || "Usuário"}
                      </span>
                      <span className="text-[11px] text-[#7F98A8]">
                        {new Date(fb.created_at).toLocaleString("pt-BR")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={fb.status}
                        onChange={(e) =>
                          handleStatusChange(
                            fb.id,
                            e.target.value as FeedbackRow["status"]
                          )
                        }
                        className="rounded-lg border border-[#2F4F64] bg-[#111E27] px-2.5 py-1 text-xs font-medium text-marfim"
                      >
                        <option value="novo">Novo</option>
                        <option value="em_analise">Em análise</option>
                        <option value="resolvido">Resolvido</option>
                      </select>
                      <button
                        onClick={() => handleDeleteFeedback(fb.id)}
                        title="Excluir recado"
                        className="rounded-lg border border-[#2F4F64] p-1.5 text-[#F2B199] hover:bg-terracota-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm text-marfim/95">
                    {fb.message}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "questionario" && (
          <div className="space-y-3">
            {responses.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#2F4F64] bg-[#182A36]/70 p-8 text-center text-sm text-[#9BB0BE]">
                Nenhuma resposta do questionário ainda.
              </div>
            ) : (
              responses.map((r) => (
                <div
                  key={r.id}
                  className="rounded-3xl border border-[#2F4F64] bg-[#182A36] p-5 shadow-lg shadow-black/15"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#29475A] pb-2">
                    <h3 className="text-sm font-semibold text-marfim">
                      {r.nome || "Anônimo"}
                    </h3>
                    <span className="text-[11px] text-[#7F98A8]">
                      {new Date(r.created_at).toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-[#C8C2B4] sm:grid-cols-2">
                    <p>
                      <strong className="text-marfim">Dispositivo:</strong>{" "}
                      {r.dispositivo || "—"}
                    </p>
                    <p>
                      <strong className="text-marfim">Cobrança:</strong>{" "}
                      {(r.cobranca || []).join(", ") || "—"}
                    </p>
                    <p>
                      <strong className="text-marfim">Faltas:</strong>{" "}
                      {r.faltas || "—"}
                    </p>
                    <p>
                      <strong className="text-marfim">Recibos:</strong>{" "}
                      {r.recibos || "—"}
                    </p>
                    <p>
                      <strong className="text-marfim">Anotações:</strong>{" "}
                      {r.anotacoes || "—"}
                    </p>
                    <p>
                      <strong className="text-marfim">Agenda:</strong>{" "}
                      {(r.agenda || []).join(", ") || "—"}
                    </p>
                  </div>
                  {r.maior_dor && (
                    <p className="mt-3 rounded-xl border border-salvia-500/30 bg-salvia-500/15 px-3 py-2 text-xs text-[#CBE2D6]">
                      <strong>Maior dor:</strong> {r.maior_dor}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "admins" && (
          <div className="space-y-4 rounded-3xl border border-[#2F4F64] bg-[#182A36] p-6 shadow-lg shadow-black/15">
            <div>
              <h2 className="text-base font-semibold text-marfim">
                E-mails autorizados no painel
              </h2>
              <p className="mt-0.5 text-xs text-[#9BB0BE]">
                Somente os e-mails listados aqui conseguem abrir{" "}
                <code className="rounded bg-[#111E27] px-1.5 py-0.5 text-[#F2B199]">
                  /centrodeoperacoes
                </code>{" "}
                e ler estatísticas/recados.
              </p>
            </div>

            <form
              onSubmit={handleAddAdmin}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="novo.admin@exemplo.com"
                className="flex-1 rounded-xl border border-[#2F4F64] bg-[#111E27] px-3.5 py-2.5 text-sm text-marfim placeholder:text-[#668193] focus:border-salvia-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-salvia-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-salvia-600"
              >
                <UserPlus className="h-4 w-4" />
                Autorizar e-mail
              </button>
            </form>

            {adminMsg && (
              <p className="rounded-xl border border-[#2F4F64] bg-[#111E27] px-3 py-2 text-xs font-medium text-[#CBE2D6]">
                {adminMsg}
              </p>
            )}

            <div className="space-y-2">
              {admins.map((a) => {
                const isOwner =
                  a.email.toLowerCase() === OWNER_EMAIL.toLowerCase();
                return (
                  <div
                    key={a.email}
                    className="flex items-center justify-between rounded-xl border border-[#2F4F64] bg-[#111E27]/60 px-4 py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-marfim">
                        {a.email}
                      </span>
                      {isOwner && (
                        <span className="rounded-full border border-salvia-500/35 bg-salvia-500/20 px-2 py-0.5 text-[10px] font-semibold text-[#9EC4B2]">
                          Principal
                        </span>
                      )}
                    </div>
                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAdmin(a.email)}
                        className="text-xs font-medium text-[#F2B199] hover:underline"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
