"use client";

import { useMemo, useState } from "react";
import { BarChart3, TrendingUp, Users, Wallet } from "lucide-react";
import { AppData } from "@/lib/types";
import { formatCurrency, getMonthKey, toISODate } from "@/lib/utils";

interface ReportsViewProps {
  data: AppData;
  discreet: boolean;
}

function calcAge(birthDate?: string): number | null {
  if (!birthDate) return null;
  const d = new Date(`${birthDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return age >= 0 && age < 120 ? age : null;
}

function countBy(items: string[]): Array<{ label: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = item.trim() || "Não informado";
    map.set(key, (map.get(key) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function ReportsView({ data, discreet }: ReportsViewProps) {
  const currentYear = String(new Date().getFullYear());
  const currentMonth = toISODate(new Date()).slice(0, 7);
  const [periodType, setPeriodType] = useState<"mes" | "ano">("mes");
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const metrics = useMemo(() => {
    const inPeriod = (date: string) =>
      periodType === "ano"
        ? date.startsWith(`${selectedYear}-`)
        : getMonthKey(date) === selectedMonth;

    const periodSessions = data.sessions.filter((s) => inPeriod(s.date));
    const realizadas = periodSessions.filter((s) => s.status === "realizada");
    const faltasCobradas = periodSessions.filter((s) => s.status === "falta_cobrada");
    const faltasAvisadas = periodSessions.filter((s) => s.status === "falta_avisada");
    const billable = [...realizadas, ...faltasCobradas];

    const faturamento = billable.reduce((acc, s) => acc + s.priceSnapshot, 0);
    const ticketMedio = billable.length > 0 ? faturamento / billable.length : 0;

    const onlineCount = periodSessions.filter((s) => s.modality === "online").length;
    const presencialCount = periodSessions.filter((s) => s.modality === "presencial").length;

    const periodPayments = data.payments.filter((p) =>
      periodType === "ano"
        ? p.month.startsWith(`${selectedYear}-`)
        : p.month === selectedMonth
    );
    const recebido = periodPayments
      .filter((p) => p.status === "pago")
      .reduce((acc, p) => acc + p.amount, 0);

    // Perfil dos pacientes cadastrados
    const ages = data.patients
      .map((p) => calcAge(p.birthDate))
      .filter((a): a is number => a !== null);
    const mediaIdade =
      ages.length > 0
        ? Math.round(ages.reduce((acc, a) => acc + a, 0) / ages.length)
        : null;

    const byGender = countBy(
      data.patients.map((p) => p.gender || "Não informado")
    );
    const byOrigin = countBy(
      data.patients.map((p) => p.howFound || "Não informado")
    ).slice(0, 5);
    const byStatus = {
      ativos: data.patients.filter((p) => p.status === "ativo").length,
      espera: data.patients.filter((p) => p.status === "espera").length,
      pausa: data.patients.filter((p) => p.status === "pausa").length,
      alta: data.patients.filter((p) => p.status === "alta").length,
    };
    const particularCount = data.patients.filter(
      (p) => p.paymentType === "particular"
    ).length;
    const convenioCount = data.patients.filter(
      (p) => p.paymentType === "convenio"
    ).length;

    // Evolução mensal do ano selecionado
    const monthly = Array.from({ length: 12 }, (_, idx) => {
      const mKey = `${selectedYear}-${String(idx + 1).padStart(2, "0")}`;
      const mBillable = data.sessions.filter(
        (s) =>
          getMonthKey(s.date) === mKey &&
          (s.status === "realizada" || s.status === "falta_cobrada")
      );
      const total = mBillable.reduce((acc, s) => acc + s.priceSnapshot, 0);
      const label = new Date(Number(selectedYear), idx, 1)
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", "");
      return { key: mKey, label, total, count: mBillable.length };
    });
    const maxMonthly = Math.max(...monthly.map((m) => m.total), 100);

    return {
      realizadas: realizadas.length,
      faltasCobradas: faltasCobradas.length,
      faltasAvisadas: faltasAvisadas.length,
      faturamento,
      recebido,
      ticketMedio,
      onlineCount,
      presencialCount,
      mediaIdade,
      byGender,
      byOrigin,
      byStatus,
      particularCount,
      convenioCount,
      monthly,
      maxMonthly,
    };
  }, [data, periodType, selectedYear, selectedMonth]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Relatórios
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Análise do faturamento, fluxo de atendimentos e perfil dos pacientes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setPeriodType("mes")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                periodType === "mes"
                  ? "bg-petroleo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Mês
            </button>
            <button
              onClick={() => setPeriodType("ano")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                periodType === "ano"
                  ? "bg-petroleo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Ano
            </button>
          </div>
          {periodType === "mes" ? (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            />
          ) : (
            <input
              type="number"
              min={2020}
              max={2100}
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-24 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            />
          )}
        </div>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl border border-emerald-200/80 bg-emerald-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>Faturamento</span>
            <Wallet className="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-slate-900">
            {formatCurrency(metrics.faturamento, discreet)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600">
            Recebido: {formatCurrency(metrics.recebido, discreet)}
          </p>
        </div>

        <div className="rounded-3xl border border-sky-200/80 bg-sky-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-sky-800">
            <span>Ticket médio</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-slate-900">
            {formatCurrency(metrics.ticketMedio, discreet)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600">
            por sessão faturada
          </p>
        </div>

        <div className="rounded-3xl border border-salvia-200 bg-salvia-50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-salvia-700">
            <span>Atendimentos</span>
            <BarChart3 className="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-slate-900">
            {metrics.realizadas}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600">
            {metrics.faltasCobradas} falta(s) cobrada(s) · {metrics.faltasAvisadas} avisada(s)
          </p>
        </div>

        <div className="rounded-3xl border border-petroleo-100 bg-petroleo-50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-petroleo-600">
            <span>Média de idade</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-slate-900">
            {metrics.mediaIdade !== null ? `${metrics.mediaIdade} anos` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600">
            {metrics.byStatus.ativos} ativos · {metrics.byStatus.espera} espera
          </p>
        </div>
      </div>

      {/* Gráfico anual */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Faturamento mensal em {selectedYear}
          </h3>
          <span className="text-xs text-slate-500">
            Online: {metrics.onlineCount} · Presencial: {metrics.presencialCount}
          </span>
        </div>
        <div className="grid h-40 grid-cols-12 items-end gap-1.5 sm:gap-2">
          {metrics.monthly.map((m) => {
            const pct = Math.max(
              m.total > 0 ? 10 : 3,
              Math.round((m.total / metrics.maxMonthly) * 100)
            );
            return (
              <div
                key={m.key}
                className="flex h-full flex-col items-center justify-end gap-1"
              >
                <div
                  title={`${m.label}: ${formatCurrency(m.total, discreet)} (${m.count} sessões)`}
                  className={`w-full rounded-t-lg transition-all duration-500 ${
                    m.total > 0 ? "bg-petroleo-600 hover:bg-petroleo-700" : "bg-slate-100"
                  }`}
                  style={{ height: `${pct}%` }}
                />
                <span className="text-[10px] font-medium capitalize text-slate-500">
                  {m.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Perfil dos pacientes */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h4 className="mb-3 text-sm font-semibold text-slate-900">
            Distribuição por gênero
          </h4>
          {metrics.byGender.length === 0 ? (
            <p className="text-xs text-slate-500">Sem pacientes cadastrados.</p>
          ) : (
            <div className="space-y-2.5">
              {metrics.byGender.map((item) => {
                const pct =
                  data.patients.length > 0
                    ? Math.round((item.count / data.patients.length) * 100)
                    : 0;
                return (
                  <div key={item.label}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.label}</span>
                      <span className="text-slate-500">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-salvia-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h4 className="mb-3 text-sm font-semibold text-slate-900">
            Como chegaram (origem)
          </h4>
          {metrics.byOrigin.length === 0 ? (
            <p className="text-xs text-slate-500">Sem dados ainda.</p>
          ) : (
            <div className="space-y-2">
              {metrics.byOrigin.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-semibold text-petroleo-600">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h4 className="mb-3 text-sm font-semibold text-slate-900">
            Resumo da carteira
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between rounded-xl bg-emerald-50 px-3 py-2">
              <span className="font-medium text-emerald-900">Ativos</span>
              <span className="font-bold text-emerald-800">{metrics.byStatus.ativos}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-amber-50 px-3 py-2">
              <span className="font-medium text-amber-900">Lista de espera</span>
              <span className="font-bold text-amber-800">{metrics.byStatus.espera}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-medium text-slate-700">Em pausa / Alta</span>
              <span className="font-bold text-slate-800">
                {metrics.byStatus.pausa} / {metrics.byStatus.alta}
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-sky-50 px-3 py-2">
              <span className="font-medium text-sky-900">Particular / Convênio</span>
              <span className="font-bold text-sky-800">
                {metrics.particularCount} / {metrics.convenioCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
