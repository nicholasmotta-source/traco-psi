import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarDays,
  Download,
  EyeOff,
  FileJson,
  Lock,
  Mic,
  NotebookPen,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "Traço Psi — Gestão simples para a clínica psi",
  description:
    "Prontuários com ditado por voz (sem IA em nuvem), agenda fixa, sala compartilhada, financeiro e Receita Saúde em um app leve para celular e computador.",
};

const FEATURES = [
  {
    icon: NotebookPen,
    title: "Prontuário essencial com voz",
    description:
      "5 campos diretos para registrar a sessão em minutos — cada um com botão Ditar para falar pelo microfone, sem IA lendo suas notas.",
    accent: "bg-salvia-50 text-salvia-700 border-salvia-200/70",
  },
  {
    icon: CalendarDays,
    title: "Agenda fixa e quinzenal",
    description:
      "Organize horários recorrentes presenciais e online, gere a semana em um clique e copie sua lista de horários livres para o WhatsApp.",
    accent: "bg-petroleo-50 text-petroleo-600 border-petroleo-100",
  },
  {
    icon: Users,
    title: "Sala compartilhada",
    description:
      "Divide consultório com outra psi? Pareie por e-mail e veja apenas “Sala ocupada” nos horários presenciais — sem nomes, valores ou sessões online.",
    accent: "bg-terracota-50 text-terracota-700 border-terracota-200/70",
  },
  {
    icon: Wallet,
    title: "Financeiro e Receita Saúde",
    description:
      "Acompanhe fechamento mensal, gráfico dos últimos 6 meses, cobranças por WhatsApp/Pix e emissão de recibos de Pessoa Física.",
    accent: "bg-amber-50 text-amber-800 border-amber-200/70",
  },
  {
    icon: EyeOff,
    title: "Modo discreto em 1 toque",
    description:
      "Precisa abrir o app perto de alguém? Oculte nomes, telefones, CPF e valores imediatamente com o ícone de olho no topo.",
    accent: "bg-petroleo-50 text-petroleo-600 border-petroleo-100",
  },
  {
    icon: Smartphone,
    title: "Feito para o celular",
    description:
      "Use direto no navegador ou instale como app na tela inicial do Android/iPhone — pensado para aqueles 5 minutos entre sessões.",
    accent: "bg-salvia-50 text-salvia-700 border-salvia-200/70",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Crie sua conta",
    description:
      "Entre com seu e-mail em menos de 1 minuto. Seus dados ficam isolados apenas na sua conta.",
  },
  {
    number: "02",
    title: "Ajuste sua rotina",
    description:
      "Cadastre seus pacientes, horários fixos e chave Pix. O app já monta sua visão de Hoje.",
  },
  {
    number: "03",
    title: "Instale no celular",
    description:
      "Adicione o Traço Psi à tela inicial para registrar sessões e consultar sua agenda de qualquer lugar.",
  },
];

export default function ApresentacaoPage() {
  return (
    <div className="min-h-screen bg-marfim text-petroleo-600">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-areia-border/80 bg-marfim/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/apresentacao" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-petroleo-500 sm:flex">
            <a href="#funcoes" className="transition hover:text-petroleo-700">
              Funções
            </a>
            <a
              href="#privacidade"
              className="transition hover:text-petroleo-700"
            >
              Privacidade
            </a>
            <a
              href="#como-comecar"
              className="transition hover:text-petroleo-700"
            >
              Como começar
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/instalar"
              className="hidden rounded-xl border border-areia-border bg-white/80 px-3.5 py-2 text-xs font-semibold text-petroleo-600 transition hover:bg-white sm:inline-flex"
            >
              Instalar app
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-petroleo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-petroleo-700"
            >
              Entrar
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-salvia-200 bg-salvia-50 px-3.5 py-1 text-xs font-semibold text-salvia-700">
              <Sparkles className="h-3.5 w-3.5" />
              Para psicólogas(os) autônomas(os)
            </span>

            <h1 className="mt-6 font-display text-4xl font-semibold leading-tight tracking-tight text-petroleo-700 sm:text-5xl lg:text-[3.4rem]">
              Cuidado, prontuários e gestão simples —{" "}
              <span className="text-terracota-500">sem IA</span> lendo suas
              sessões.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-petroleo-500 sm:text-lg">
              O <strong>Traço Psi</strong> reúne agenda, registro rápido de
              sessões, sala compartilhada e financeiro em um só lugar leve —
              pensado para funcionar no celular entre um atendimento e outro.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-petroleo-700 sm:w-auto"
              >
                Começar grátis
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/instalar"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-areia-border bg-white px-7 py-3.5 text-sm font-semibold text-petroleo-600 shadow-sm transition hover:bg-areia sm:w-auto"
              >
                <Download className="h-4 w-4 text-salvia-600" />
                Instalar no celular
              </Link>
            </div>

            {/* Trust pills */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5 text-xs font-medium text-petroleo-500">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-areia-border bg-white/80 px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-salvia-600" />
                Sem IA lendo prontuários
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-areia-border bg-white/80 px-3 py-1.5">
                <Mic className="h-3.5 w-3.5 text-terracota-500" />
                Ditado por voz em cada campo
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-areia-border bg-white/80 px-3 py-1.5">
                <FileJson className="h-3.5 w-3.5 text-petroleo-500" />
                Backup livre em JSON
              </span>
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="funcoes"
          className="border-y border-areia-border/80 bg-white/55 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-terracota-500">
                Tudo o que importa na rotina
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-petroleo-700 sm:text-4xl">
                Sem menus confusos. Só o que você realmente usa.
              </h2>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-3xl border border-areia-border bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${feat.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-petroleo-700">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-petroleo-500">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Privacy highlight */}
        <section id="privacidade" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="overflow-hidden rounded-3xl bg-petroleo-600 p-8 text-marfim shadow-xl sm:p-12">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-salvia-100">
                  <Lock className="h-3.5 w-3.5" />
                  Sigilo em primeiro lugar
                </span>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-snug text-white sm:text-4xl">
                  Seus prontuários não viram treino de inteligência artificial.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-marfim/85 sm:text-base">
                  No Traço Psi, você escreve ou dita por voz os pontos
                  essenciais da sessão — sem enviar texto clínico para modelos
                  de IA. Cada conta é isolada por regras de segurança no banco e
                  você pode baixar todos os seus dados em JSON quando quiser.
                </p>
              </div>

              <div className="space-y-3 lg:col-span-5">
                {[
                  "Contas 100% isoladas com autenticação segura",
                  "Sala compartilhada mostra só “Sala ocupada” no presencial",
                  "Exportação completa em .json para backup ou outras ferramentas",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 text-sm text-white/95"
                  >
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-salvia-300" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How to start */}
        <section
          id="como-comecar"
          className="border-t border-areia-border/80 bg-areia/40 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-xl text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-salvia-700">
                Simples do início ao fim
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-petroleo-700">
                Comece em 3 passos
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="rounded-3xl border border-areia-border bg-white p-6"
                >
                  <span className="font-display text-3xl font-semibold text-terracota-400">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-petroleo-700">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-petroleo-500">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <h2 className="font-display text-3xl font-semibold text-petroleo-700 sm:text-4xl">
            Pronta para simplificar a gestão do seu consultório?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-petroleo-500 sm:text-base">
            Crie sua conta gratuitamente e teste no celular hoje mesmo.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-petroleo-700 sm:w-auto"
            >
              Criar conta / Entrar
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/questionario"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-areia-border bg-white px-7 py-3.5 text-sm font-semibold text-petroleo-600 transition hover:bg-areia sm:w-auto"
            >
              Responder questionário rápido
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-areia-border bg-white/70 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-petroleo-500 sm:flex-row sm:px-6">
          <BrandLogo size="sm" showText subtitle="Cuidado, prontuários e gestão simples." />
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link href="/" className="hover:text-petroleo-700">
              Acessar app
            </Link>
            <Link href="/instalar" className="hover:text-petroleo-700">
              Instalar no celular
            </Link>
            <Link href="/questionario" className="hover:text-petroleo-700">
              Questionário
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
