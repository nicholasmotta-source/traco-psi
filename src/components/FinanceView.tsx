"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  MessageCircle,
  Undo2,
  Wallet,
} from "lucide-react";
import { AppData } from "@/lib/types";
import { buildReceitaSaudeCsv } from "@/lib/receitaSaude";
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDayNumber,
  formatMonthLabel,
  formatName,
  formatShortDate,
  getMonthKey,
  isValidCpf,
  maskCpf,
  toISODate,
} from "@/lib/utils";

interface FinanceViewProps {
  data: AppData;
  discreet: boolean;
  onMarkPaid: (
    patientId: string,
    month: string,
    amount: number,
    paymentId?: string
  ) => void;
  onUnmarkPaid: (patientId: string, month: string) => void;
  onMarkBillingSent: (patientId: string, month: string, amount: number) => void;
  onToggleSessionPaid: (sessionId: string) => void;
  onToggleReceipt: (paymentId: string) => void;
  onMarkReceitaExported: (paymentIds: string[]) => void;
  onQuickSavePatientCpf?: (patientId: string, cpf: string) => void;
  onCopyText: (text: string, label: string) => void;
}

export function FinanceView({
  data,
  discreet,
  onMarkPaid,
  onUnmarkPaid,
  onMarkBillingSent,
  onToggleSessionPaid,
  onToggleReceipt,
  onMarkReceitaExported,
  onQuickSavePatientCpf,
  onCopyText,
}: FinanceViewProps) {
  const [subTab, setSubTab] = useState<"fechamento" | "recibos">("fechamento");
  const [selectedMonth, setSelectedMonth] = useState(
    toISODate(new Date()).slice(0, 7)
  );
  const [selectedForReceita, setSelectedForReceita] = useState<Set<string>>(
    () => new Set()
  );
  const [receitaErrors, setReceitaErrors] = useState<string[]>([]);
  const [editingCpfFor, setEditingCpfFor] = useState<string | null>(null);
  const [cpfDraft, setCpfDraft] = useState("");
  const [cpfInlineError, setCpfInlineError] = useState<string | null>(null);
  const profCpfDigits = (data.settings.cpf || "").replace(/\D/g, "");
  const isProfCpfValid = isValidCpf(profCpfDigits);

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));

  const billableSessions = data.sessions.filter(
    (s) =>
      getMonthKey(s.date) === selectedMonth &&
      (s.status === "realizada" || s.status === "falta_cobrada")
  );

  const totalSessions = billableSessions.filter(
    (s) => s.status === "realizada"
  ).length;
  const totalNoShows = billableSessions.filter(
    (s) => s.status === "falta_cobrada"
  ).length;

  const groupedByPatient = data.patients
    .map((patient) => {
      const sessions = billableSessions
        .filter((s) => s.patientId === patient.id)
        .sort((a, b) => a.date.localeCompare(b.date));
      if (sessions.length === 0) return null;
      const total = sessions.reduce((acc, s) => acc + s.priceSnapshot, 0);
      const payment = data.payments.find(
        (p) => p.patientId === patient.id && p.month === selectedMonth
      );
      return {
        patient,
        sessions,
        total,
        paid: payment?.status === "pago",
        payment,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const monthTotal = groupedByPatient.reduce((acc, g) => acc + g.total, 0);
  const monthReceivable = groupedByPatient
    .filter((g) => !g.paid && g.patient.paymentType !== "convenio")
    .reduce((acc, g) => {
      const unpaidSessions = g.sessions
        .filter((s) => !s.paid)
        .reduce((sAcc, s) => sAcc + s.priceSnapshot, 0);
      return acc + unpaidSessions;
    }, 0);

  // Dados para o gráfico dos últimos 6 meses
  const safeMonth = /^\d{4}-\d{2}$/.test(selectedMonth)
    ? selectedMonth
    : toISODate(new Date()).slice(0, 7);
  const [chartYear, chartMonth] = safeMonth.split("-").map(Number);
  const chartMonths = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(chartYear, chartMonth - 1 - (5 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const total = data.sessions
      .filter(
        (s) =>
          getMonthKey(s.date) === key &&
          (s.status === "realizada" || s.status === "falta_cobrada")
      )
      .reduce((acc, s) => acc + s.priceSnapshot, 0);
    const label = d
      .toLocaleDateString("pt-BR", { month: "short" })
      .replace(".", "");
    return { key, label, total };
  });
  const maxChartTotal = Math.max(...chartMonths.map((c) => c.total), 100);

  const pendingReceipts = data.payments.filter(
    (p) => p.status === "pago" && p.receiptStatus === "pendente"
  );
  const issuedReceipts = data.payments.filter(
    (p) => p.status === "pago" && p.receiptStatus === "emitido"
  );

  const buildBillingMessage = (
    item: (typeof groupedByPatient)[number]
  ): string => {
    const firstName = item.patient.name.split(" ")[0];
    const dates = item.sessions
      .map((s) =>
        s.status === "falta_cobrada"
          ? `${formatShortDate(s.date)} (falta s/ aviso)`
          : formatShortDate(s.date)
      )
      .join(", ");
    const monthLabel = formatMonthLabel(selectedMonth);
    const totalText = formatCurrency(item.total);
    const template = data.settings.msgBillingTemplate?.trim();
    if (template) {
      return template
        .replaceAll("{nome}", firstName)
        .replaceAll("{mes}", monthLabel)
        .replaceAll("{qtd}", String(item.sessions.length))
        .replaceAll("{datas}", dates)
        .replaceAll("{valor}", totalText)
        .replaceAll("{pix}", data.settings.pixKey || "");
    }
    return `Oi, ${firstName}! Segue o fechamento de ${monthLabel}:\n\n• ${item.sessions.length} sessão(ões): ${dates}\n• Total: ${totalText}\n\nChave Pix: ${data.settings.pixKey}\n\nQuando fizer, me manda o comprovante por aqui. Obrigada!`;
  };

  const handleExportCsv = () => {
    const header = "Paciente,Tipo,Sessoes,Total,Status,Cobranca_Enviada,Pago_Em\n";
    const rows = groupedByPatient
      .map((item) => {
        const status =
          item.patient.paymentType === "convenio"
            ? "convenio"
            : item.paid
              ? "pago"
              : "pendente";
        const name = `"${item.patient.name.replaceAll('"', '""')}"`;
        const total = item.total.toFixed(2).replace(".", ",");
        return [
          name,
          item.patient.paymentType,
          item.sessions.length,
          `"${total}"`,
          status,
          item.payment?.billingSentAt || "",
          item.payment?.paidAt || "",
        ].join(",");
      })
      .join("\n");
    const blob = new Blob([`\uFEFF${header}${rows}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fechamento-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildSummaryText = () => {
    const lines = groupedByPatient.map((g) => {
      const status =
        g.patient.paymentType === "convenio"
          ? "Convênio"
          : g.paid
            ? "Pago"
            : g.payment?.billingSentAt
              ? "Cobrança enviada"
              : "Pendente";
      return `• ${g.patient.name}: ${g.sessions.length} sessão(ões) — ${formatCurrency(g.total)} (${status})`;
    });
    return `Fechamento ${formatMonthLabel(selectedMonth)}\n\n${lines.join("\n")}\n\nTotal do mês: ${formatCurrency(monthTotal)}\nFalta receber: ${formatCurrency(monthReceivable)}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Financeiro
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Fechamento mensal automático e controle de recibos (Receita Saúde)
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => {
              if (/^\d{4}-\d{2}$/.test(e.target.value)) {
                setSelectedMonth(e.target.value);
              }
            }}
            className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 sm:w-auto"
          />
          <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-white p-1 sm:inline-flex">
            <button
              onClick={() => setSubTab("fechamento")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                subTab === "fechamento"
                  ? "bg-terracota-500 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              Fechamento
            </button>
            <button
              onClick={() => setSubTab("recibos")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                subTab === "recibos"
                  ? "bg-petroleo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Recibos ({pendingReceipts.length})
            </button>
          </div>
        </div>
      </div>

      {subTab === "fechamento" ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-3xl border border-emerald-200/80 bg-emerald-50/50 p-4 shadow-sm">
              <p className="text-xs font-semibold text-emerald-800">
                Realizadas
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                {totalSessions}
              </p>
            </div>
            <div className="rounded-3xl border border-rose-200/80 bg-rose-50/50 p-4 shadow-sm">
              <p className="text-xs font-semibold text-rose-800">
                Faltas cobradas
              </p>
              <p className="mt-1 text-xl font-bold text-rose-600 sm:text-2xl">
                {totalNoShows}
              </p>
            </div>
            <div className="rounded-3xl border border-sky-200/80 bg-sky-50/50 p-4 shadow-sm">
              <p className="truncate text-xs font-semibold text-sky-800">
                Total do mês
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900 sm:text-2xl">
                {formatCurrency(monthTotal, discreet)}
              </p>
            </div>
            <div className="rounded-3xl border border-amber-200/80 bg-amber-50/50 p-4 shadow-sm">
              <p className="text-xs font-semibold text-amber-800">
                Falta receber
              </p>
              <p className="mt-1 text-lg font-bold text-amber-700 sm:text-2xl">
                {formatCurrency(monthReceivable, discreet)}
              </p>
            </div>
          </div>

          {/* Gráfico simples mês a mês */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Mês a mês (últimos 6 meses)
              </h3>
              <span className="text-xs text-slate-500">
                Realizadas + faltas cobradas
              </span>
            </div>
            <div className="grid h-36 grid-cols-6 items-end gap-3">
              {chartMonths.map((item, idx) => {
                const heightPct = Math.max(
                  item.total > 0 ? 12 : 4,
                  Math.round((item.total / maxChartTotal) * 100)
                );
                const isSelected = item.key === selectedMonth;
                return (
                  <div
                    key={`${item.key}-${idx}`}
                    className="flex h-full flex-col items-center justify-end gap-1.5"
                  >
                    <span className="text-[10px] font-medium text-slate-500">
                      {discreet
                        ? "•••"
                        : item.total > 0
                          ? `R$ ${(item.total / 1000).toFixed(1).replace(".", ",")}k`
                          : "—"}
                    </span>
                    <div
                      title={`${item.label}: ${formatCurrency(item.total, discreet)}`}
                      className={`w-full max-w-[44px] rounded-t-lg transition-all duration-500 ${
                        isSelected
                          ? "bg-brand-600 shadow-sm"
                          : item.total > 0
                            ? "bg-brand-200 hover:bg-brand-500/70"
                            : "bg-slate-100"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span
                      className={`text-[11px] font-medium capitalize ${
                        isSelected ? "text-brand-700" : "text-slate-500"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Clique em uma sessão para marcar/desmarcar como <strong>paga avulsa</strong>.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  onCopyText(buildSummaryText(), "Resumo do mês copiado!")
                }
                disabled={groupedByPatient.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Copy className="h-3.5 w-3.5" />
                Copiar resumo
              </button>
              <button
                onClick={handleExportCsv}
                disabled={groupedByPatient.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar CSV
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {groupedByPatient.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Nenhuma sessão realizada ou falta cobrada em{" "}
                {formatMonthLabel(selectedMonth)}.
              </div>
            ) : (
              groupedByPatient.map((item) => (
                <div
                  key={item.patient.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatName(item.patient.name, discreet)}
                      </p>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {item.patient.billingMode === "sessao"
                          ? "Por sessão"
                          : "Mensal"}
                      </span>
                      {item.patient.paymentType === "convenio" ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          Convênio
                        </span>
                      ) : item.paid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Recebido
                        </span>
                      ) : item.payment?.billingSentAt ? (
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700">
                          Cobrança enviada ({formatShortDate(item.payment.billingSentAt)})
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.sessions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onToggleSessionPaid(s.id)}
                          title={
                            s.paid
                              ? "Sessão paga (clique para desmarcar)"
                              : "Clique para marcar esta sessão como paga avulsa"
                          }
                          className={`rounded-md px-2 py-0.5 text-xs font-medium transition ${
                            s.paid
                              ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200"
                              : s.status === "falta_cobrada"
                                ? "bg-rose-100 text-rose-700 hover:bg-rose-200"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          dia {formatDayNumber(s.date)}
                          {s.status === "falta_cobrada" ? " · falta" : ""}
                          {s.paid ? " ✓" : ""}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="mr-1 text-base font-semibold text-slate-900">
                      {formatCurrency(item.total, discreet)}
                    </span>

                    {item.patient.paymentType !== "convenio" && item.paid && (
                      <button
                        onClick={() =>
                          onUnmarkPaid(item.patient.id, selectedMonth)
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        Desfazer
                      </button>
                    )}

                    {item.patient.paymentType !== "convenio" && !item.paid && (
                      <>
                        <a
                          href={buildWhatsAppUrl(
                            buildBillingMessage(item),
                            item.patient.phone
                          )}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() =>
                            onMarkBillingSent(
                              item.patient.id,
                              selectedMonth,
                              item.total
                            )
                          }
                          title="Abrir WhatsApp com cobrança + Pix e marcar como enviada"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                          {item.payment?.billingSentAt ? "Reenviar" : "Cobrar"}
                        </a>
                        <button
                          onClick={() => {
                            onCopyText(
                              buildBillingMessage(item),
                              "Mensagem de cobrança copiada e marcada como enviada!"
                            );
                            onMarkBillingSent(
                              item.patient.id,
                              selectedMonth,
                              item.total
                            );
                          }}
                          title="Copiar mensagem de cobrança"
                          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            onMarkPaid(
                              item.patient.id,
                              selectedMonth,
                              item.total
                            )
                          }
                          className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                        >
                          Recebi
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {(() => {
            const pendingImported = data.payments.filter(
              (p) => p.status === "pendente"
            );
            if (pendingImported.length === 0) return null;
            return (
              <div className="space-y-3 rounded-3xl border border-amber-200/80 bg-amber-50/40 p-4 sm:p-5">
                <div>
                  <h3 className="text-sm font-semibold text-amber-900">
                    Cobranças em aberto ({pendingImported.length})
                  </h3>
                  <p className="text-xs text-amber-800/80">
                    Pendências registradas ou importadas (incluindo meses anteriores e sem sessão vinculada).
                  </p>
                </div>
                <div className="space-y-2">
                  {pendingImported.map((pay) => {
                    const patient = patientMap.get(pay.patientId);
                    const pName = patient?.name || "Paciente";
                    const msg = `Oi, ${pName.split(" ")[0]}! Passando para lembrar do pagamento em aberto (${pay.description || pay.month}) no valor de ${formatCurrency(pay.amount)}. Chave Pix: ${data.settings.pixKey || "—"}.`;
                    return (
                      <div
                        key={pay.id}
                        className="flex flex-col gap-2 rounded-2xl border border-amber-200/70 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {formatName(pName, discreet)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {pay.description
                              ? pay.description.replace(/Importado recebido/i, "Pendente")
                              : `Ref. ${pay.month}`}
                            {pay.billingSentAt
                              ? ` · Cobrança enviada (${formatShortDate(pay.billingSentAt)})`
                              : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mr-1 text-sm font-semibold text-amber-800">
                            {formatCurrency(pay.amount, discreet)}
                          </span>
                          <a
                            href={buildWhatsAppUrl(msg, patient?.phone)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() =>
                              onMarkBillingSent(
                                pay.patientId,
                                pay.month,
                                pay.amount
                              )
                            }
                            title="Abrir WhatsApp com cobrança + Pix"
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                            Cobrar
                          </a>
                          <button
                            onClick={() => {
                              onCopyText(msg, "Mensagem de cobrança copiada!");
                              onMarkBillingSent(pay.patientId, pay.month, pay.amount);
                            }}
                            title="Copiar mensagem de cobrança"
                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              onMarkPaid(
                                pay.patientId,
                                pay.month,
                                pay.amount,
                                pay.id
                              )
                            }
                            className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                          >
                            Recebi
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4 text-sm text-brand-900">
            <strong>Receita Saúde em lote (CSV oficial v2.1):</strong> marque
            apenas os pagamentos que deseja lançar (opcional — se já emitiu algum
            manualmente, basta deixar desmarcado) e clique em{" "}
            <em>Baixar CSV Receita Saúde</em> para subir no{" "}
            <strong>Carnê-Leão Web (e-CAC) → Escrituração → Importar</strong>.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">
                {selectedForReceita.size} selecionado(s)
              </span>
              <button
                type="button"
                onClick={() => {
                  const completeIds = pendingReceipts
                    .filter((p) => {
                      const pt = patientMap.get(p.patientId);
                      const ben = (pt?.cpf || "").replace(/\D/g, "");
                      const payCpf = (pt?.guardianCpf || "").replace(/\D/g, "") || ben;
                      return (
                        isProfCpfValid &&
                        isValidCpf(ben) &&
                        isValidCpf(payCpf) &&
                        p.amount > 0
                      );
                    })
                    .map((p) => p.id);
                  setSelectedForReceita(new Set(completeIds));
                  setReceitaErrors([]);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50"
              >
                Selecionar completos
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedForReceita(new Set());
                  setReceitaErrors([]);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50"
              >
                Limpar
              </button>
            </div>
            <button
              type="button"
              disabled={selectedForReceita.size === 0}
              onClick={() => {
                const chosen = data.payments.filter((p) =>
                  selectedForReceita.has(p.id)
                );
                const result = buildReceitaSaudeCsv(
                  chosen,
                  data.patients,
                  data.settings
                );
                if (result.errors.length > 0) {
                  setReceitaErrors(result.errors);
                  return;
                }
                setReceitaErrors([]);
                const blob = new Blob([result.csv], {
                  type: "text/csv;charset=utf-8;",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `receita-saude-${selectedMonth}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                onMarkReceitaExported(chosen.map((p) => p.id));
                setSelectedForReceita(new Set());
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-petroleo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-petroleo-700 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar CSV Receita Saúde
            </button>
          </div>

          {!isProfCpfValid && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <strong>Atenção:</strong> preencha o <strong>Seu CPF (11 dígitos)</strong> em{" "}
              <strong>Ajustes</strong> para liberar a exportação em lote do Receita Saúde.
            </div>
          )}

          {receitaErrors.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <p className="font-semibold">
                Corrija antes de exportar para a Receita Federal:
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {receitaErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Para emitir ({pendingReceipts.length})
            </h3>
            {pendingReceipts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                Nenhum recibo pendente de emissão.
              </p>
            ) : (
              pendingReceipts.map((pay) => {
                const patient = patientMap.get(pay.patientId);
                const payerName =
                  patient?.guardianName || patient?.name || "Paciente";
                const payerCpf =
                  patient?.guardianCpf || patient?.cpf || "Não informado";
                const copyPayload = `Pagador: ${payerName}\nCPF: ${payerCpf}\nValor: ${formatCurrency(pay.amount)}\nData pagamento: ${pay.paidAt ? formatShortDate(pay.paidAt) : "—"}`;
                const beneficiaryDigits = (patient?.cpf || "").replace(/\D/g, "");
                const payerDigits =
                  (patient?.guardianCpf || "").replace(/\D/g, "") ||
                  beneficiaryDigits;
                const missingFields: string[] = [];
                if (!isProfCpfValid) missingFields.push("seu CPF válido (Ajustes)");
                if (!isValidCpf(beneficiaryDigits))
                  missingFields.push("CPF válido do paciente");
                else if (!isValidCpf(payerDigits))
                  missingFields.push("CPF válido do pagador");
                if (!pay.paidAt) missingFields.push("data do pagamento");
                const isComplete = missingFields.length === 0;
                const isChecked = isComplete && selectedForReceita.has(pay.id);
                return (
                  <div
                    key={pay.id}
                    className={`flex flex-col gap-3 rounded-2xl border p-4 shadow-sm transition sm:flex-row sm:items-center sm:justify-between ${
                      isChecked
                        ? "border-petroleo-500 bg-petroleo-50/40"
                        : !isComplete
                          ? "border-amber-200 bg-amber-50/30"
                          : "border-slate-200/80 bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        disabled={!isComplete}
                        checked={isChecked}
                        onChange={() =>
                          setSelectedForReceita((prev) => {
                            const next = new Set(prev);
                            if (next.has(pay.id)) next.delete(pay.id);
                            else next.add(pay.id);
                            return next;
                          })
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-petroleo-600 disabled:cursor-not-allowed disabled:opacity-40"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {formatName(payerName, discreet)}
                          {patient?.guardianName && (
                            <span className="ml-1 text-xs font-normal text-slate-500">
                              (por {formatName(patient.name, discreet)})
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          CPF: {discreet ? "•••.•••.•••-••" : maskCpf(payerCpf)} ·
                          Pago em{" "}
                          {pay.paidAt ? formatShortDate(pay.paidAt) : "—"}
                        </p>
                        {!isComplete && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              Falta: {missingFields.join(", ")}
                            </span>
                            {patient &&
                              !isValidCpf(beneficiaryDigits) &&
                              onQuickSavePatientCpf && (
                                editingCpfFor === patient.id ? (
                                  <span className="inline-flex flex-wrap items-center gap-1">
                                    <input
                                      value={cpfDraft}
                                      maxLength={14}
                                      onChange={(e) => {
                                        setCpfDraft(e.target.value);
                                        setCpfInlineError(null);
                                      }}
                                      placeholder="000.000.000-00"
                                      className="w-32 rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!isValidCpf(cpfDraft)) {
                                          setCpfInlineError("CPF inválido");
                                          return;
                                        }
                                        onQuickSavePatientCpf(patient.id, cpfDraft);
                                        setEditingCpfFor(null);
                                        setCpfDraft("");
                                        setCpfInlineError(null);
                                      }}
                                      className="rounded-lg bg-petroleo-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                                    >
                                      Salvar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingCpfFor(null);
                                        setCpfDraft("");
                                        setCpfInlineError(null);
                                      }}
                                      className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600"
                                    >
                                      Cancelar
                                    </button>
                                    {cpfInlineError && (
                                      <span className="text-[11px] font-semibold text-rose-600">
                                        {cpfInlineError}
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCpfFor(patient.id);
                                      setCpfDraft(patient.cpf || "");
                                    }}
                                    className="text-[11px] font-semibold text-petroleo-600 underline"
                                  >
                                    Inserir CPF agora
                                  </button>
                                )
                              )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mr-1 text-sm font-semibold text-slate-900">
                        {formatCurrency(pay.amount, discreet)}
                      </span>
                      <button
                        onClick={() =>
                          onCopyText(copyPayload, "Dados para recibo copiados!")
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copiar dados
                      </button>
                      <button
                        onClick={() => onToggleReceipt(pay.id)}
                        className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                      >
                        Emitido
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {issuedReceipts.length > 0 && (
            <section className="space-y-2.5 pt-2">
              <h3 className="text-sm font-semibold text-slate-500">
                Emitidos ({issuedReceipts.length})
              </h3>
              {issuedReceipts.map((pay) => {
                const patient = patientMap.get(pay.patientId);
                return (
                  <div
                    key={pay.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs text-slate-600"
                  >
                    <span>
                      {formatName(patient?.name || "Paciente", discreet)} ·{" "}
                      {formatCurrency(pay.amount, discreet)}
                    </span>
                    <button
                      onClick={() => onToggleReceipt(pay.id)}
                      className="font-medium text-slate-500 hover:text-slate-800 hover:underline"
                    >
                      Desfazer
                    </button>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
