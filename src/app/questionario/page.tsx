"use client";

import { useState } from "react";
import {
  Calendar,
  Check,
  FileText,
  Heart,
  NotebookPen,
  Smartphone,
  Sparkles,
  UserX,
  Wallet,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

interface Answers {
  nome: string;
  dispositivo: string;
  cobranca: string[];
  faltas: string;
  recibos: string;
  anotacoes: string;
  agenda: string[];
  maiorDor: string;
}

const INITIAL: Answers = {
  nome: "",
  dispositivo: "",
  cobranca: [],
  faltas: "",
  recibos: "",
  anotacoes: "",
  agenda: [],
  maiorDor: "",
};

const ACCENTS = {
  emerald: {
    ring: "border-emerald-200 bg-emerald-50/40",
    badge: "bg-emerald-100 text-emerald-700",
    selected: "border-emerald-600 bg-emerald-600 text-white shadow-emerald-200",
    idle: "border-emerald-100 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60",
  },
  amber: {
    ring: "border-amber-200 bg-amber-50/40",
    badge: "bg-amber-100 text-amber-700",
    selected: "border-amber-500 bg-amber-500 text-white shadow-amber-200",
    idle: "border-amber-100 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/60",
  },
  sky: {
    ring: "border-sky-200 bg-sky-50/40",
    badge: "bg-sky-100 text-sky-700",
    selected: "border-sky-600 bg-sky-600 text-white shadow-sky-200",
    idle: "border-sky-100 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/60",
  },
  violet: {
    ring: "border-violet-200 bg-violet-50/40",
    badge: "bg-violet-100 text-violet-700",
    selected: "border-violet-600 bg-violet-600 text-white shadow-violet-200",
    idle: "border-violet-100 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50/60",
  },
  rose: {
    ring: "border-rose-200 bg-rose-50/40",
    badge: "bg-rose-100 text-rose-700",
    selected: "border-rose-500 bg-rose-500 text-white shadow-rose-200",
    idle: "border-rose-100 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50/60",
  },
  teal: {
    ring: "border-teal-200 bg-teal-50/40",
    badge: "bg-teal-100 text-teal-700",
    selected: "border-teal-600 bg-teal-600 text-white shadow-teal-200",
    idle: "border-teal-100 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/60",
  },
  indigo: {
    ring: "border-indigo-200 bg-indigo-50/40",
    badge: "bg-indigo-100 text-indigo-700",
    selected: "border-indigo-600 bg-indigo-600 text-white shadow-indigo-200",
    idle: "border-indigo-100 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60",
  },
} as const;

type AccentKey = keyof typeof ACCENTS;

function OptionChip({
  label,
  selected,
  accent,
  onClick,
}: {
  label: string;
  selected: boolean;
  accent: AccentKey;
  onClick: () => void;
}) {
  const styles = ACCENTS[accent];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all duration-150 ${
        selected ? `${styles.selected} shadow-md` : styles.idle
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span>{label}</span>
        {selected && <Check className="h-4 w-4 shrink-0" />}
      </span>
    </button>
  );
}

function QuestionCard({
  number,
  title,
  subtitle,
  icon,
  accent,
  children,
}: {
  number: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  accent: AccentKey;
  children: React.ReactNode;
}) {
  const styles = ACCENTS[accent];
  return (
    <section
      className={`rounded-3xl border p-5 shadow-sm transition hover:shadow-md sm:p-6 ${styles.ring}`}
    >
      <div className="mb-4 flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${styles.badge}`}
        >
          {icon}
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Pergunta {number}
          </span>
          <h2 className="text-base font-semibold leading-snug text-slate-900">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function QuestionarioPage() {
  const [answers, setAnswers] = useState<Answers>(INITIAL);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedToCloud, setSavedToCloud] = useState(false);

  const toggleMulti = (field: "cobranca" | "agenda", value: string) => {
    setAnswers((prev) => {
      const list = prev[field];
      return {
        ...prev,
        [field]: list.includes(value)
          ? list.filter((i) => i !== value)
          : [...list, value],
      };
    });
  };

  const answeredCount = [
    Boolean(answers.dispositivo),
    answers.cobranca.length > 0,
    Boolean(answers.faltas),
    Boolean(answers.recibos),
    Boolean(answers.anotacoes),
    answers.agenda.length > 0,
    Boolean(answers.maiorDor.trim()),
  ].filter(Boolean).length;
  const progressPct = Math.round((answeredCount / 7) * 100);

  const buildSummary = () =>
    [
      `*Rotina do Consultório — ${answers.nome || "Psicóloga"}*`,
      ``,
      `• *Dispositivo:* ${answers.dispositivo || "—"}`,
      `• *Cobrança:* ${answers.cobranca.join(", ") || "—"}`,
      `• *Faltas/remarcações:* ${answers.faltas || "—"}`,
      `• *Recibos/impostos:* ${answers.recibos || "—"}`,
      `• *Anotações/prontuário:* ${answers.anotacoes || "—"}`,
      `• *Agenda:* ${answers.agenda.join(", ") || "—"}`,
      `• *Maior dor hoje:* ${answers.maiorDor || "—"}`,
    ].join("\n");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSaveError(null);

    try {
      window.localStorage.setItem(
        "consultorio_questionario_respostas",
        JSON.stringify({ ...answers, savedAt: new Date().toISOString() })
      );
    } catch {
      // ignora erro de storage local
    }

    const client = getSupabaseClient();
    if (client) {
      const { error } = await client
        .from("psico_questionario_respostas")
        .insert({
          nome: answers.nome.trim() || null,
          dispositivo: answers.dispositivo || null,
          cobranca: answers.cobranca,
          faltas: answers.faltas || null,
          recibos: answers.recibos || null,
          anotacoes: answers.anotacoes || null,
          agenda: answers.agenda,
          maior_dor: answers.maiorDor.trim() || null,
        });

      if (error) {
        setSaveError(
          "Não foi possível enviar para a nuvem agora. Tente novamente em instantes."
        );
        setSubmitting(false);
        return;
      }
      setSavedToCloud(true);
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-warm-50 to-amber-50 px-4 py-12">
        <div className="mx-auto max-w-xl animate-fade-slide rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-slate-900">
            Respostas enviadas!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {savedToCloud
              ? "Obrigada! Suas respostas já foram salvas automaticamente no sistema — não precisa enviar mais nada."
              : "Obrigada! Suas respostas foram salvas neste aparelho."}
          </p>

          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-6 text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
          >
            Editar e reenviar respostas
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50/70 via-warm-50 to-amber-50/70 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        {/* Hero */}
        <div className="mb-6 rounded-3xl border border-white bg-white/85 p-6 text-center shadow-sm backdrop-blur sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            Leva menos de 3 minutos
          </span>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Como é a sua rotina no consultório?
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Suas respostas ajudam a criar um sistema leve, colorido e focado no
            que realmente facilita o seu dia.
          </p>

          {/* Barra de progresso */}
          <div className="mx-auto mt-5 max-w-sm">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Progresso</span>
              <span>
                {answeredCount} de 7 ({progressPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nome */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <label className="mb-1.5 block text-sm font-semibold text-slate-900">
              Seu nome <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <input
              maxLength={120}
              value={answers.nome}
              onChange={(e) => setAnswers({ ...answers, nome: e.target.value })}
              placeholder="Ex.: Dra. Ana"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <QuestionCard
            number="1"
            title="Onde você mais usa ou olharia o sistema?"
            icon={<Smartphone className="h-5 w-5" />}
            accent="emerald"
          >
            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                "Celular entre sessões",
                "Computador no fim do dia",
                "Os dois igualmente",
              ].map((opt) => (
                <OptionChip
                  key={opt}
                  label={opt}
                  accent="emerald"
                  selected={answers.dispositivo === opt}
                  onClick={() => setAnswers({ ...answers, dispositivo: opt })}
                />
              ))}
            </div>
          </QuestionCard>

          <QuestionCard
            number="2"
            title="Como você costuma cobrar?"
            subtitle="Pode marcar mais de uma opção"
            icon={<Wallet className="h-5 w-5" />}
            accent="amber"
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                "Por sessão (avulsa)",
                "Pacote mensal",
                "Fechamento no fim do mês",
                "Convênio",
              ].map((opt) => (
                <OptionChip
                  key={opt}
                  label={opt}
                  accent="amber"
                  selected={answers.cobranca.includes(opt)}
                  onClick={() => toggleMulti("cobranca", opt)}
                />
              ))}
            </div>
          </QuestionCard>

          <QuestionCard
            number="3"
            title="Quando um paciente falta ou desmarca em cima da hora:"
            icon={<UserX className="h-5 w-5" />}
            accent="rose"
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                "Cobro se avisar com menos de 24h",
                "Sempre tento repor o horário",
                "Não costumo cobrar",
                "Decido caso a caso",
              ].map((opt) => (
                <OptionChip
                  key={opt}
                  label={opt}
                  accent="rose"
                  selected={answers.faltas === opt}
                  onClick={() => setAnswers({ ...answers, faltas: opt })}
                />
              ))}
            </div>
          </QuestionCard>

          <QuestionCard
            number="4"
            title="Como você emite recibos hoje?"
            icon={<FileText className="h-5 w-5" />}
            accent="sky"
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                "Pessoa Física (Receita Saúde)",
                "Pessoa Jurídica (Nota Fiscal)",
                "Os dois",
                "Ainda não emito / raramente",
              ].map((opt) => (
                <OptionChip
                  key={opt}
                  label={opt}
                  accent="sky"
                  selected={answers.recibos === opt}
                  onClick={() => setAnswers({ ...answers, recibos: opt })}
                />
              ))}
            </div>
          </QuestionCard>

          <QuestionCard
            number="5"
            title="Sobre anotações das sessões / prontuário:"
            icon={<NotebookPen className="h-5 w-5" />}
            accent="violet"
          >
            <div className="grid gap-2.5">
              {[
                "Prefiro manter no papel ou em outro lugar",
                "Quero só um campo livre de anotações rápidas",
                "Quero histórico estruturado por sessão (sem IA)",
                "Gostaria de usar IA para resumir sessões",
              ].map((opt) => (
                <OptionChip
                  key={opt}
                  label={opt}
                  accent="violet"
                  selected={answers.anotacoes === opt}
                  onClick={() => setAnswers({ ...answers, anotacoes: opt })}
                />
              ))}
            </div>
          </QuestionCard>

          <QuestionCard
            number="6"
            title="Como funciona sua agenda?"
            subtitle="Pode marcar mais de uma opção"
            icon={<Calendar className="h-5 w-5" />}
            accent="teal"
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                "Horários fixos semanais",
                "Horários quinzenais",
                "Muda bastante toda semana",
                "Já uso Google Agenda",
              ].map((opt) => (
                <OptionChip
                  key={opt}
                  label={opt}
                  accent="teal"
                  selected={answers.agenda.includes(opt)}
                  onClick={() => toggleMulti("agenda", opt)}
                />
              ))}
            </div>
          </QuestionCard>

          <QuestionCard
            number="7"
            title="Se o sistema resolvesse só 1 dor sua já nesta semana, qual seria?"
            icon={<Heart className="h-5 w-5" />}
            accent="indigo"
          >
            <textarea
              rows={3}
              maxLength={2000}
              value={answers.maiorDor}
              onChange={(e) =>
                setAnswers({ ...answers, maiorDor: e.target.value })
              }
              placeholder="Conte com suas palavras o que mais te toma tempo ou dá trabalho hoje..."
              className="w-full rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </QuestionCard>

          {saveError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {saveError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 px-6 py-4 text-sm font-semibold text-white shadow-lg transition hover:brightness-105 disabled:opacity-60"
          >
            {submitting ? "Enviando respostas..." : "Enviar respostas"}
          </button>
        </form>
      </div>
    </main>
  );
}
