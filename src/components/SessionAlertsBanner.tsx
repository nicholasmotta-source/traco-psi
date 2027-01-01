"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, BellRing, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { AppData, Session, SessionStatus } from "@/lib/types";
import { formatName, toISODate } from "@/lib/utils";

const NOTIFIED_KEY = "traco_psi_notified_sessions_v1";

function readNotified(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(NOTIFIED_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function saveNotified(set: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    // mantém só os últimos 100 registros
    const arr = Array.from(set).slice(-100);
    window.localStorage.setItem(NOTIFIED_KEY, JSON.stringify(arr));
  } catch {
    // ignora erro
  }
}

interface SessionAlertsBannerProps {
  data: AppData;
  discreet: boolean;
  onUpdateSessionStatus: (sessionId: string, status: SessionStatus) => void;
}

export function SessionAlertsBanner({
  data,
  discreet,
  onUpdateSessionStatus,
}: SessionAlertsBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showAllOverdue, setShowAllOverdue] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported");
    } else {
      setPermission(Notification.permission);
    }
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const patientMap = useMemo(
    () => new Map(data.patients.map((p) => [p.id, p])),
    [data.patients]
  );

  const { upcoming, overdue } = useMemo(() => {
    const todayISO = toISODate(new Date(nowMs));
    const durationMs = (data.settings.sessionDuration || 50) * 60 * 1000;
    const up: Array<{ session: Session; minsLeft: number }> = [];
    const ov: Session[] = [];

    for (const s of data.sessions) {
      if (s.status !== "agendada" && s.status !== "confirmada") continue;
      if (s.date > todayISO) continue;
      const startMs = new Date(`${s.date}T${s.time}:00`).getTime();
      if (Number.isNaN(startMs)) continue;
      const diffMs = startMs - nowMs;

      if (s.date === todayISO && diffMs > 0 && diffMs <= 30 * 60 * 1000) {
        up.push({ session: s, minsLeft: Math.ceil(diffMs / 60000) });
      } else if (nowMs > startMs + durationMs || s.date < todayISO) {
        ov.push(s);
      }
    }

    up.sort((a, b) => a.minsLeft - b.minsLeft);
    ov.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    return { upcoming: up, overdue: ov };
  }, [data.sessions, data.settings.sessionDuration, nowMs]);

  useEffect(() => {
    if (permission !== "granted") return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const notified = readNotified();
    let changed = false;

    for (const { session, minsLeft } of upcoming) {
      const key = `up:${session.id}`;
      if (minsLeft <= 15 && !notified.has(key)) {
        const pName = formatName(
          patientMap.get(session.patientId)?.name || "Paciente",
          discreet
        );
        try {
          new Notification("Sessão prestes a começar", {
            body: `${pName} às ${session.time} (em ${minsLeft} min).`,
          });
          notified.add(key);
          changed = true;
        } catch {
          // ignora erro de notificação
        }
      }
    }

    for (const session of overdue) {
      const key = `ov:${session.id}`;
      if (!notified.has(key)) {
        const pName = formatName(
          patientMap.get(session.patientId)?.name || "Paciente",
          discreet
        );
        try {
          new Notification("Atendimento sem baixa", {
            body: `${pName} (${session.time}) já passou do horário e ainda está como agendada.`,
          });
          notified.add(key);
          changed = true;
        } catch {
          // ignora erro de notificação
        }
      }
    }

    if (changed) saveNotified(notified);
  }, [upcoming, overdue, permission, patientMap, discreet]);

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const res = await Notification.requestPermission();
    setPermission(res);
  };

  if (upcoming.length === 0 && overdue.length === 0 && permission === "granted") {
    return null;
  }

  return (
    <div className="space-y-3">
      {upcoming.map(({ session, minsLeft }) => {
        const name = formatName(
          patientMap.get(session.patientId)?.name || "Paciente",
          discreet
        );
        return (
          <div
            key={`up-${session.id}`}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-sky-600" />
              <span>
                <strong>Em {minsLeft} min:</strong> sessão com{" "}
                <strong>{name}</strong> às {session.time} ({session.modality}).
              </span>
            </div>
          </div>
        );
      })}

      {overdue.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            {overdue.length === 1
              ? "1 sessão passou do horário sem baixa"
              : `${overdue.length} sessões passaram do horário sem baixa`}
          </div>
          <div className="space-y-2">
            {(showAllOverdue ? overdue : overdue.slice(0, 5)).map((s) => {
              const name = formatName(
                patientMap.get(s.patientId)?.name || "Paciente",
                discreet
              );
              return (
                <div
                  key={`ov-${s.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs text-slate-800"
                >
                  <span>
                    <strong>{name}</strong> · {s.date.slice(8, 10)}/
                    {s.date.slice(5, 7)} às {s.time}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => onUpdateSessionStatus(s.id, "realizada")}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1 font-semibold text-white hover:bg-brand-700"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Realizada
                    </button>
                    <button
                      onClick={() => onUpdateSessionStatus(s.id, "falta_avisada")}
                      className={`rounded-lg border px-2.5 py-1 font-medium ${
                        !data.settings.chargeNoShow
                          ? "border-amber-300 bg-amber-100/70 text-amber-900 hover:bg-amber-100"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Falta avisada
                    </button>
                    <button
                      onClick={() => onUpdateSessionStatus(s.id, "falta_cobrada")}
                      className={`rounded-lg border px-2.5 py-1 font-medium ${
                        data.settings.chargeNoShow
                          ? "border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Falta cobrada
                    </button>
                  </div>
                </div>
              );
            })}
            {overdue.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllOverdue((prev) => !prev)}
                className="w-full rounded-xl border border-amber-200 bg-white/70 px-3 py-1.5 text-center text-xs font-semibold text-amber-900 transition hover:bg-white"
              >
                {showAllOverdue
                  ? "Mostrar menos"
                  : `Ver mais ${overdue.length - 5} sessão(ões) sem baixa (${overdue.length} no total)`}
              </button>
            )}
          </div>
        </div>
      )}

      {permission === "default" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2">
            <Bell className="h-4 w-4 text-petroleo-600" />
            Quer receber avisos no celular/navegador antes das sessões e de atendimentos sem baixa?
          </span>
          <button
            type="button"
            onClick={requestPermission}
            className="inline-flex items-center gap-1.5 rounded-xl bg-petroleo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-petroleo-700"
          >
            <BellRing className="h-3.5 w-3.5" />
            Ativar notificações
          </button>
        </div>
      )}
    </div>
  );
}
