"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileText,
  MessageCircle,
  Wallet,
} from "lucide-react";
import { AppData } from "@/lib/types";
import {
  formatCurrency,
  formatDayNumber,
  formatMonthLabel,
  formatName,
  formatShortDate,
  getMonthKey,
  maskCpf,
  toISODate,
} from "@/lib/utils";

interface FinanceViewProps {
  data: AppData;
  discreet: boolean;
  onMarkPaid: (patientId: string, month: string, amount: number) => void;
  onToggleReceipt: (paymentId: string) => void;
  onCopyText: (text: string, label: string) => void;
}

export function FinanceView({
  data,
  discreet,
  onMarkPaid,
  onToggleReceipt,
  onCopyText,
}: FinanceViewProps) {
  const [subTab, setSubTab] = useState<"fechamento" | "recibos">("fechamento");
  const [selectedMonth, setSelectedMonth] = useState(
    toISODate(new Date()).slice(0, 7)
  );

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
    .reduce((acc, g) => acc + g.total, 0);

  // Dados para o gráfico dos últimos 6 meses
  const chartMonths = Array.from({ length: 6 }, (_, i) => {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 1 - (5 - i), 1);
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
            onChange={(e) => setSelectedMonth(e.target.value)}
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
              {chartMonths.map((item) => {
                const heightPct = Math.max(
                  item.total > 0 ? 12 : 4,
                  Math.round((item.total / maxChartTotal) * 100)
                );
                const isSelected = item.key === selectedMonth;
                return (
                  <div
                    key={item.key}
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
                      {item.patient.paymentType === "convenio" ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          Convênio
                        </span>
                      ) : item.paid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Recebido
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.sessions.map((s) => (
                        <span
                          key={s.id}
                          title={
                            s.status === "falta_cobrada"
                              ? "Falta sem aviso (cobrada)"
                              : "Realizada"
                          }
                          className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                            s.status === "falta_cobrada"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          dia {formatDayNumber(s.date)}
                          {s.status === "falta_cobrada" ? " · falta" : ""}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="mr-1 text-base font-semibold text-slate-900">
                      {formatCurrency(item.total, discreet)}
                    </span>

                    {item.patient.paymentType !== "convenio" && !item.paid && (
                      <>
                        <button
                          onClick={() =>
                            onCopyText(
                              buildBillingMessage(item),
                              "Mensagem de cobrança copiada!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                          Cobrar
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
        </>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4 text-sm text-brand-900">
            <strong>Como usar no Receita Saúde:</strong> 1) Clique em{" "}
            <em>Copiar dados</em> · 2) Emita no app da Receita Federal · 3)
            Marque como <em>Emitido</em> aqui.
          </div>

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
                return (
                  <div
                    key={pay.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                  >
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
