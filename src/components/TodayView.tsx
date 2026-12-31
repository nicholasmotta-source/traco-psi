"use client";

import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Copy,
  MessageCircle,
  Video,
  MapPin,
  AlertCircle,
  Plus,
  CalendarDays,
  Wallet,
  FileText,
  NotebookPen,
  Pencil,
} from "lucide-react";
import { AppData, Session, SessionStatus } from "@/lib/types";
import {
  buildGoogleCalendarUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatName,
  formatShortDate,
  getMonthKey,
  pluralize,
  toISODate,
} from "@/lib/utils";
import { SessionAlertsBanner } from "./SessionAlertsBanner";

interface TodayViewProps {
  data: AppData;
  discreet: boolean;
  onUpdateSessionStatus: (sessionId: string, status: SessionStatus) => void;
  onOpenRecordSession: (session: Session) => void;
  onEditSession: (session: Session) => void;
  onQuickAddSession: () => void;
  onGoToTab: (tab: "hoje" | "agenda" | "pacientes" | "financeiro") => void;
  onCopyText: (text: string, label: string) => void;
  onSelectPatient: (patientId: string) => void;
}

const STATUS_LABEL: Record<SessionStatus, string> = {
  agendada: "Agendada",
  realizada: "Realizada",
  falta_avisada: "Falta avisada",
  falta_cobrada: "Falta cobrada",
  cancelada: "Cancelada",
};

export function TodayView({
  data,
  discreet,
  onUpdateSessionStatus,
  onOpenRecordSession,
  onEditSession,
  onQuickAddSession,
  onGoToTab,
  onCopyText,
  onSelectPatient,
}: TodayViewProps) {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const todayISO = toISODate(today);
  const tomorrowISO = toISODate(tomorrow);

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));

  const todaySessions = data.sessions
    .filter((s) => s.date === todayISO && s.status !== "cancelada")
    .sort((a, b) => a.time.localeCompare(b.time));

  const tomorrowSessions = data.sessions
    .filter((s) => s.date === tomorrowISO && s.status !== "cancelada")
    .sort((a, b) => a.time.localeCompare(b.time));

  const pendingPayments = data.payments.filter((p) => p.status === "pendente");
  const currentMonthKey = todayISO.slice(0, 7);

  // Alinhado com FinanceView: soma também sessões cobráveis do mês sem pagamento marcado como pago
  const pendingFromSessions = data.patients
    .map((patient) => {
      if (patient.paymentType === "convenio") return null;
      const hasPaidRecord = data.payments.some(
        (p) =>
          p.patientId === patient.id &&
          p.month === currentMonthKey &&
          p.status === "pago"
      );
      if (hasPaidRecord) return null;
      const hasPendingRecord = pendingPayments.some(
        (p) => p.patientId === patient.id && p.month === currentMonthKey
      );
      if (hasPendingRecord) return null;
      const unpaidSessions = data.sessions.filter(
        (s) =>
          s.patientId === patient.id &&
          getMonthKey(s.date) === currentMonthKey &&
          (s.status === "realizada" || s.status === "falta_cobrada") &&
          !s.paid
      );
      if (unpaidSessions.length === 0) return null;
      const amount = unpaidSessions.reduce(
        (acc, s) => acc + s.priceSnapshot,
        0
      );
      return {
        id: `session_due_${patient.id}_${currentMonthKey}`,
        patientId: patient.id,
        month: currentMonthKey,
        amount,
        description: `${pluralize(unpaidSessions.length, "sessão", "sessões")} em ${currentMonthKey}`,
        paidAt: undefined as string | undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const openReceivables = [
    ...pendingPayments.map((p) => ({
      id: p.id,
      patientId: p.patientId,
      month: p.month,
      amount: p.amount,
      description: p.description,
      paidAt: p.paidAt,
    })),
    ...pendingFromSessions,
  ];
  const totalPending = openReceivables.reduce((acc, p) => acc + p.amount, 0);

  const pendingReceipts = data.payments.filter(
    (p) => p.status === "pago" && p.receiptStatus === "pendente"
  );

  const completedToday = todaySessions.filter(
    (s) => s.status === "realizada"
  ).length;
  const progressPercent =
    todaySessions.length === 0
      ? 0
      : Math.round((completedToday / todaySessions.length) * 100);

  const nextSession = todaySessions.find((s) => s.status === "agendada");
  const formattedDate = today.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const getLastFollowUp = (patientId: string, currentSessionId: string) => {
    const prev = data.sessions
      .filter(
        (s) =>
          s.patientId === patientId &&
          s.id !== currentSessionId &&
          s.followUps &&
          s.followUps.length > 0
      )
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))[0];
    return prev?.followUps?.[0] || null;
  };

  const buildReminder = (session: Session) => {
    const patient = patientMap.get(session.patientId);
    if (!patient) return "";
    const firstName = patient.name.split(" ")[0];
    const where =
      session.modality === "online"
        ? `online (${data.settings.onlineLink || "link enviado em breve"})`
        : "no consultório";
    const dayText = session.date === todayISO ? "hoje" : "amanhã";
    const template = data.settings.msgReminderTemplate?.trim();
    if (template) {
      return template
        .replaceAll("{nome}", firstName)
        .replaceAll("{dia}", dayText)
        .replaceAll("{horario}", session.time)
        .replaceAll("{local}", where);
    }
    return `Oi, ${firstName}! Passando para confirmar nossa sessão ${dayText} às ${session.time}, ${where}. Qualquer imprevisto me avisa por aqui. Até lá!`;
  };

  return (
    <div className="space-y-6">
      <SessionAlertsBanner
        data={data}
        discreet={discreet}
        onUpdateSessionStatus={onUpdateSessionStatus}
      />
      {/* Saudação */}
      <div className="flex flex-col gap-4 rounded-3xl border border-brand-100/80 bg-white/80 p-5 shadow-sm backdrop-blur sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            {formattedDate}
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900">
            Olá, {data.settings.practitionerName.split(" ")[0]}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {todaySessions.length === 0
              ? "Nenhuma sessão agendada para hoje."
              : nextSession
                ? `${pluralize(todaySessions.length, "sessão hoje", "sessões hoje")} (${completedToday} ${completedToday === 1 ? "realizada" : "realizadas"}). Próxima às ${nextSession.time} com ${formatName(patientMap.get(nextSession.patientId)?.name || "Paciente", discreet)}.`
                : `Todas as ${pluralize(todaySessions.length, "sessão de hoje já foi atualizada", "sessões de hoje já foram atualizadas")}.`}
          </p>

          {todaySessions.length > 0 && (
            <div className="mt-3 max-w-sm">
              <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>Progresso do dia</span>
                <span>
                  {completedToday}/{todaySessions.length} ({progressPercent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-brand-100">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <button
          onClick={onQuickAddSession}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-petroleo-600/15 transition hover:bg-petroleo-700"
        >
          <Plus className="h-4 w-4" />
          Nova sessão
        </button>
      </div>

      {/* KPIs na paleta oficial Traço Psi */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl border border-salvia-200 bg-salvia-50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-salvia-700">Sessões hoje</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-salvia-100 text-salvia-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-petroleo-600">
            {todaySessions.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {pluralize(completedToday, "realizada", "realizadas")}
          </p>
        </div>

        <button
          onClick={() => onGoToTab("agenda")}
          className="rounded-3xl border border-petroleo-100 bg-petroleo-50 p-4 text-left shadow-sm transition hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-petroleo-600">Horários fixos</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-petroleo-100 text-petroleo-600">
              <CalendarDays className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-petroleo-600">
            {data.recurringSlots.length}
          </p>
          <p className="mt-0.5 text-xs font-medium text-petroleo-500">
            Ver agenda →
          </p>
        </button>

        <button
          onClick={() => onGoToTab("financeiro")}
          className="rounded-3xl border border-terracota-200 bg-terracota-50 p-4 text-left shadow-sm transition hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-terracota-700">A receber</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-terracota-100 text-terracota-700">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-bold text-petroleo-600 sm:text-2xl">
            {formatCurrency(totalPending, discreet)}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {pluralize(
              openReceivables.length,
              "cobrança pendente",
              "cobranças pendentes"
            )}
          </p>
        </button>

        <button
          onClick={() => onGoToTab("financeiro")}
          className="rounded-3xl border border-areia-border bg-areia-soft p-4 text-left shadow-sm transition hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-petroleo-600">Recibos</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-areia text-petroleo-600">
              <FileText className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-petroleo-600">
            {pendingReceipts.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Receita Saúde</p>
        </button>
      </div>

      {/* Lista de sessões de hoje */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Sessões de hoje
            </h3>
            <button
              onClick={() => onGoToTab("agenda")}
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Ver semana
            </button>
          </div>

          {todaySessions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Nenhuma sessão marcada para hoje. Clique em{" "}
              <strong>Nova sessão</strong> ou gere a partir da agenda semanal.
            </div>
          ) : (
            <div className="space-y-3">
              {todaySessions.map((session) => {
                const patient = patientMap.get(session.patientId);
                const isDone = session.status === "realizada";
                const isNoShow =
                  session.status === "falta_cobrada" ||
                  session.status === "falta_avisada";
                return (
                  <div
                    key={session.id}
                    className={`rounded-xl border p-4 transition ${
                      isDone
                        ? "border-brand-100 bg-brand-50/50"
                        : isNoShow
                          ? "border-amber-200 bg-amber-50/50"
                          : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1.5 text-center">
                          <span className="block text-sm font-semibold text-slate-900">
                            {session.time}
                          </span>
                          <span className="flex items-center justify-center gap-0.5 text-[10px] font-medium text-slate-500">
                            {session.modality === "online" ? (
                              <>
                                <Video className="h-3 w-3 text-amber-600" />
                                online
                              </>
                            ) : (
                              <>
                                <MapPin className="h-3 w-3 text-brand-600" />
                                sala
                              </>
                            )}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => onSelectPatient(session.patientId)}
                              className="text-left text-sm font-semibold text-slate-900 hover:text-brand-700 hover:underline"
                            >
                              {formatName(patient?.name || "Paciente", discreet)}
                            </button>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                isDone
                                  ? "bg-brand-100 text-brand-700"
                                  : isNoShow
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {STATUS_LABEL[session.status]}
                            </span>
                          </div>
                          {session.quickNote && !discreet && (
                            <p
                              title={session.quickNote}
                              className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-slate-500"
                            >
                              {session.quickNote}
                            </p>
                          )}
                          {(() => {
                            const lastFollowUp = getLastFollowUp(
                              session.patientId,
                              session.id
                            );
                            if (!lastFollowUp || discreet) return null;
                            return (
                              <p className="mt-1.5 break-words rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900">
                                <strong>Retomar:</strong> {lastFollowUp}
                              </p>
                            );
                          })()}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                        <button
                          onClick={() => onOpenRecordSession(session)}
                          className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                        >
                          <NotebookPen className="h-3.5 w-3.5" />
                          {session.recordedAt ? "Ver registro" : "Registrar"}
                        </button>
                        <select
                          aria-label="Status da sessão"
                          value={session.status}
                          onChange={(e) =>
                            onUpdateSessionStatus(
                              session.id,
                              e.target.value as SessionStatus
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
                        >
                          <option value="agendada">Agendada</option>
                          <option value="realizada">Realizada</option>
                          <option value="falta_avisada">Falta avisada</option>
                          <option value="falta_cobrada">Falta cobrada</option>
                          <option value="cancelada">Cancelada</option>
                        </select>

                        <button
                          onClick={() => onEditSession(session)}
                          title="Editar data, horário ou modalidade"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        <a
                          href={buildWhatsAppUrl(
                            buildReminder(session),
                            patient?.phone
                          )}
                          target="_blank"
                          rel="noreferrer"
                          title={
                            patient?.phone
                              ? "Abrir WhatsApp com lembrete pronto"
                              : "Abrir WhatsApp (paciente sem telefone cadastrado)"
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                          WhatsApp
                        </a>

                        <button
                          onClick={() =>
                            onCopyText(
                              buildReminder(session),
                              "Lembrete copiado para o WhatsApp!"
                            )
                          }
                          title="Copiar lembrete"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>

                        {session.modality === "online" &&
                          data.settings.onlineLink?.trim() && (
                            <a
                              href={data.settings.onlineLink.trim()}
                              target="_blank"
                              rel="noreferrer"
                              title="Abrir sala de vídeo (Meet/Zoom)"
                              className="inline-flex items-center justify-center rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 transition hover:bg-amber-100"
                            >
                              <Video className="h-3.5 w-3.5" />
                            </a>
                          )}

                        <a
                          href={buildGoogleCalendarUrl({
                            title: `Sessão — ${patient?.name || "Paciente"}`,
                            date: session.date,
                            time: session.time,
                            durationMinutes: data.settings.sessionDuration,
                            details: `Atendimento ${session.modality}`,
                            location:
                              session.modality === "online"
                                ? data.settings.onlineLink
                                : data.settings.clinicName,
                          })}
                          target="_blank"
                          rel="noreferrer"
                          title="Adicionar ao Google Agenda"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Coluna lateral: Amanhã + Pendências */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-brand-600" />
              Amanhã
            </h3>
            {tomorrowSessions.length === 0 ? (
              <p className="text-sm text-slate-500">
                Nenhuma sessão cadastrada para amanhã.
              </p>
            ) : (
              <div className="space-y-2.5">
                {tomorrowSessions.map((session) => {
                  const patient = patientMap.get(session.patientId);
                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-warm-50 px-3 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {session.time} ·{" "}
                          {formatName(patient?.name || "Paciente", discreet)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {session.modality === "online"
                            ? "Online"
                            : "Presencial"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onEditSession(session)}
                          title="Editar data, horário ou modalidade"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-brand-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {session.modality === "online" &&
                          data.settings.onlineLink?.trim() && (
                            <a
                              href={data.settings.onlineLink.trim()}
                              target="_blank"
                              rel="noreferrer"
                              title="Abrir sala de vídeo (Meet/Zoom)"
                              className="inline-flex items-center justify-center rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                            >
                              <Video className="h-3.5 w-3.5" />
                            </a>
                          )}
                        <a
                          href={buildWhatsAppUrl(
                            buildReminder(session),
                            patient?.phone
                          )}
                          target="_blank"
                          rel="noreferrer"
                          title="Abrir WhatsApp com lembrete de amanhã"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3 w-3 text-emerald-600" />
                          Lembrar
                        </a>
                        <button
                          onClick={() =>
                            onCopyText(
                              buildReminder(session),
                              "Lembrete de amanhã copiado!"
                            )
                          }
                          title="Copiar lembrete de amanhã"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              Pagamentos em aberto
            </h3>
            {openReceivables.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-brand-700">
                <CheckCircle2 className="h-4 w-4" />
                Tudo em dia por aqui!
              </p>
            ) : (
              <div className="space-y-2.5">
                {openReceivables.map((pay) => {
                  const patient = patientMap.get(pay.patientId);
                  return (
                    <div
                      key={pay.id}
                      className="flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50/50 px-3 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {formatName(patient?.name || "Paciente", discreet)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {pay.description
                            ? pay.description.replace(
                                /Importado recebido/i,
                                "Pendente"
                              )
                            : `Ref. ${pay.month}`}
                          {pay.paidAt ? ` · ${formatShortDate(pay.paidAt)}` : ""}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-slate-900">
                        {formatCurrency(pay.amount, discreet)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
