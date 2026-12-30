import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  EyeOff,
  Lock,
  Mic,
  NotebookPen,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "Traço Psi | Prontuário, Pix e Receita Saúde entre sessões",
  description:
    "Prontuário, Pix e Receita Saúde resolvidos entre uma sessão e outra. Sem menus desnecessários, sem IA generativa lendo seus relatos e com seus dados sempre seus.",
};

const PAINS = [
  {
    icon: Mic,
    label: "Registro de sessão",
    hook: "Prontuário acumulado para a noite.",
    pain: "Pouco tempo entre pacientes para digitar tudo no computador.",
    solution: "5 campos diretos (resumo, retomar, combinados, técnicas e nota privada) com botão Ditar.",
    tone: "salvia" as const,
    preview: (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-xl border border-salvia-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-salvia-700 shadow-sm">
          <Mic className="h-3 w-3" />
          Ditar campo a campo
        </span>
        <span className="inline-flex items-center gap-1 rounded-xl bg-salvia-100 px-2.5 py-1 text-[11px] font-medium text-salvia-700">
          5 campos essenciais
        </span>
      </div>
    ),
  },
  {
    icon: Wallet,
    label: "Cobrança e pagamentos",
    hook: "Caçando comprovante no WhatsApp.",
    pain: "Fim de mês rolando conversas e galeria para saber quem pagou.",
    solution: "Fechamento mensal claro com mensagem pronta e sua chave Pix.",
    tone: "terracota" as const,
    preview: (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-xl bg-salvia-100 px-2.5 py-1 text-[11px] font-semibold text-salvia-700">
          <CheckCircle2 className="h-3 w-3" />
          Pago
        </span>
        <span className="inline-flex items-center gap-1 rounded-xl bg-terracota-100 px-2.5 py-1 text-[11px] font-semibold text-terracota-700">
          Pendente
        </span>
        <span className="inline-flex items-center rounded-xl border border-terracota-200 bg-white px-2.5 py-1 text-[11px] font-medium text-petroleo-600 shadow-sm">
          Copiar Pix
        </span>
      </div>
    ),
  },
  {
    icon: ReceiptText,
    label: "Receita Saúde",
    hook: "Redigitar CPF recibo por recibo.",
    pain: "Todo mês conferindo número por número para evitar erro de digitação.",
    solution: "Confere CPF e gera o arquivo no formato oficial para importar no Carnê-Leão Web.",
    tone: "petroleo" as const,
    preview: (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-xl border border-petroleo-100 bg-white px-2.5 py-1 text-[11px] font-semibold text-petroleo-600 shadow-sm">
          <Check className="h-3 w-3 text-salvia-600" />
          CPF conferido
        </span>
        <span className="inline-flex items-center gap-1 rounded-xl bg-petroleo-600 px-2.5 py-1 text-[11px] font-semibold text-white">
          <Download className="h-3 w-3" />
          Arquivo de importação
        </span>
      </div>
    ),
  },
  {
    icon: Users,
    label: "Sala compartilhada",
    hook: "“A sala está livre hoje às 16h?”",
    pain: "Mensagens toda semana com a colega para não chocar horários.",
    solution: "Mostra só “Sala ocupada” no presencial. Online e nomes ficam ocultos.",
    tone: "terracota" as const,
    preview: (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-terracota-200/80 bg-white px-3 py-1.5 text-[11px] shadow-sm">
        <span className="font-medium text-petroleo-500">16:00 · Colega</span>
        <span className="rounded-full bg-petroleo-100 px-2 py-0.5 font-semibold text-petroleo-600">
          Sala ocupada
        </span>
      </div>
    ),
  },
  {
    icon: NotebookPen,
    label: "Memória entre sessões",
    hook: "Buscando caderno antes da sessão.",
    pain: "Dois minutos antes de atender, tentando lembrar onde pararam.",
    solution: "A tela Hoje já exibe o lembrete “Retomar:” da última conversa.",
    tone: "petroleo" as const,
    preview: (
      <div className="rounded-xl border border-petroleo-100 bg-white px-3 py-1.5 text-[11px] text-petroleo-500 shadow-sm">
        <strong className="text-petroleo-600">Retomar:</strong> limites no
        trabalho e descanso.
      </div>
    ),
  },
  {
    icon: EyeOff,
    label: "Privacidade na tela",
    hook: "Medo de abrir a agenda em público.",
    pain: "Perto de alguém, um olhar rápido expõe nome, telefone ou valor.",
    solution: "Um toque no modo discreto oculta dados sensíveis na hora.",
    tone: "salvia" as const,
    preview: (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-salvia-200 bg-white px-3 py-1.5 text-[11px] shadow-sm">
        <span className="inline-flex items-center gap-1.5 font-semibold text-salvia-700">
          <EyeOff className="h-3.5 w-3.5" />
          Modo discreto ativo
        </span>
        <span className="font-medium tracking-widest text-petroleo-500/70">
          ••••••
        </span>
      </div>
    ),
  },
];

const EXTRA_BASICS = [
  {
    icon: CalendarDays,
    title: "Agenda fixa e quinzenal",
    description:
      "Horários recorrentes presenciais e online, geração da semana e lista de horários livres pronta para copiar no WhatsApp.",
    tone: "petroleo" as const,
  },
  {
    icon: Smartphone,
    title: "No navegador ou no celular",
    description:
      "Use no computador durante o atendimento ou fixe o ícone na tela inicial do Android e do iPhone em poucos toques.",
    tone: "salvia" as const,
  },
];

const TONE_STYLES = {
  salvia: "bg-salvia-100/80 text-salvia-700 border-salvia-200/80",
  petroleo: "bg-petroleo-50 text-petroleo-600 border-petroleo-100",
  terracota: "bg-terracota-100/70 text-terracota-700 border-terracota-200/80",
};

const TONE_DOT = {
  salvia: "bg-salvia-500",
  petroleo: "bg-petroleo-600",
  terracota: "bg-terracota-500",
};

const TONE_BAND = {
  salvia: "border-salvia-200/80 bg-salvia-50/90",
  petroleo: "border-petroleo-100 bg-petroleo-50/85",
  terracota: "border-terracota-200/80 bg-terracota-50/90",
};

const TONE_LABEL = {
  salvia: "text-salvia-700",
  petroleo: "text-petroleo-600",
  terracota: "text-terracota-700",
};

const STEPS = [
  {
    number: "01",
    title: "Crie sua conta",
    description:
      "Entre com seu e-mail em menos de um minuto. Seus dados ficam isolados apenas na sua conta.",
  },
  {
    number: "02",
    title: "Ajuste sua rotina",
    description:
      "Cadastre pacientes, horários fixos e chave Pix. A tela Hoje já organiza os atendimentos do dia.",
  },
  {
    number: "03",
    title: "Instale no celular",
    description:
      "Adicione o Traço Psi à tela inicial para consultar a agenda e registrar sessões de qualquer lugar.",
  },
];

const FAQS = [
  {
    q: "Como funciona o ditado por voz? Alguma IA lê meus prontuários?",
    a: "O botão Ditar é opcional e usa o reconhecimento de voz nativo do seu navegador ou celular (serviço de Google, Apple ou Microsoft, que normalmente precisa de internet). O Traço Psi não grava o áudio, não envia prontuários salvos para IAs generativas nem os usa para treinamento. Se preferir, basta digitar normalmente.",
  },
  {
    q: "Como funciona o arquivo do Receita Saúde?",
    a: "Não é uma integração direta com a Receita Federal. Na aba Financeiro → Recibos, você marca os pagamentos do mês, o app confere se falta CPF ou algum dado obrigatório e gera o arquivo no formato oficial para importar no Carnê-Leão Web / Receita Saúde sem redigitar um por um.",
  },
  {
    q: "Divido sala com uma colega. Ela vê meus pacientes?",
    a: "Não. O pareamento por e-mail compartilha apenas blocos “Sala ocupada” dos horários presenciais. Atendimentos online, nomes, anotações e valores nunca são exibidos.",
  },
  {
    q: "Como funciona o teste grátis e o cancelamento?",
    a: "Você tem 30 dias grátis com acesso completo, sem pedir cartão. Depois, é um plano único sem recursos travados: R$ 39,90/mês ou R$ 399/ano (2 meses grátis). Após o primeiro pagamento você tem garantia de 7 dias (CDC) e pode cancelar em 1 clique, sem precisar mandar e-mail. Se expirar ou cancelar, sua conta vira somente leitura e a exportação completa continua sempre liberada — seus prontuários nunca ficam trancados.",
  },
  {
    q: "Preciso baixar em loja de aplicativos?",
    a: "Não. Funciona direto no navegador do computador ou celular e, depois de entrar na conta, você pode adicionar o ícone à tela inicial.",
  },
  {
    q: "E se um dia eu quiser levar meus dados para outra ferramenta?",
    a: "Nos ajustes, você baixa a qualquer momento uma cópia completa com pacientes, agenda, sessões e financeiro.",
  },
];

export default function ApresentacaoPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-marfim text-petroleo-600">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-areia-border/90 bg-marfim/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/apresentacao" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-petroleo-500 sm:flex">
            <a href="#dores" className="transition hover:text-petroleo-700">
              Como funciona
            </a>
            <a
              href="#privacidade"
              className="transition hover:text-petroleo-700"
            >
              Privacidade
            </a>
            <a href="#planos" className="transition hover:text-petroleo-700">
              Planos
            </a>
            <a href="#duvidas" className="transition hover:text-petroleo-700">
              Dúvidas
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-petroleo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-petroleo-700"
            >
              Entrar
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero with official Brand Book blooms */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-32 -top-24 h-[460px] w-[460px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(109, 140, 126, 0.16) 0%, rgba(109, 140, 126, 0) 70%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 top-10 h-[440px] w-[440px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(201, 125, 96, 0.16) 0%, rgba(201, 125, 96, 0) 70%)",
            }}
          />

          <div className="relative z-10 mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="font-script text-2xl font-semibold text-terracota-500">
                Cuidado, prontuários e gestão simples
              </p>

              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-petroleo-600 sm:text-5xl lg:text-[3.1rem]">
                Prontuário, Pix e Receita Saúde resolvidos entre uma sessão e outra.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-petroleo-500 sm:text-lg">
                Feito para o celular de quem atende de forma autônoma. Sem menus
                desnecessários, sem entregar seus relatos para IA generativa e
                com seus dados sempre seus.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-petroleo-700"
                >
                  Testar 30 dias grátis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <p className="mt-3.5 text-xs text-petroleo-500/85">
                Acesso completo sem cartão. Depois,{" "}
                <a
                  href="#planos"
                  className="font-semibold text-petroleo-600 underline decoration-areia-border underline-offset-4 hover:decoration-petroleo-600"
                >
                  R$ 39,90/mês ou R$ 399/ano
                </a>
                .
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-areia-border/90 pt-6 text-xs font-medium text-petroleo-600">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-salvia-500" />
                  LGPD e dados isolados por conta
                </span>
                <span className="inline-flex items-center gap-2">
                  <ReceiptText className="h-4 w-4 text-terracota-500" />
                  Arquivo pronto para Carnê-Leão Web
                </span>
                <span className="inline-flex items-center gap-2">
                  <Download className="h-4 w-4 text-petroleo-500" />
                  Baixe todos os seus dados quando quiser
                </span>
              </div>
            </div>

            {/* Pure HTML/CSS animated preview of the real app (0 KB media, crisp vector) */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-3xl border border-areia-border bg-white p-5 shadow-md sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(109, 140, 126, 0.12) 0%, rgba(109, 140, 126, 0) 70%)",
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 -left-14 h-40 w-40 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(201, 125, 96, 0.1) 0%, rgba(201, 125, 96, 0) 70%)",
                  }}
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between border-b border-areia-border/70 pb-4">
                    <BrandLogo
                      size="sm"
                      showText
                      subtitle="Terça, 29 de dezembro"
                    />
                    <span className="inline-flex items-center gap-1 rounded-full bg-salvia-100 px-2.5 py-1 text-[11px] font-semibold text-salvia-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Hoje
                    </span>
                  </div>

                  <div className="mt-4 rounded-2xl border border-areia-border/70 bg-areia-soft p-3.5">
                    <div className="flex items-center justify-between text-xs font-medium text-petroleo-600">
                      <span>Progresso do dia</span>
                      <span className="relative h-4 w-28 text-right font-semibold text-salvia-700">
                        <span className="hero-count-old absolute right-0 top-0 whitespace-nowrap">
                          2 de 4 sessões
                        </span>
                        <span className="hero-count-new absolute right-0 top-0 whitespace-nowrap opacity-0">
                          3 de 4 sessões
                        </span>
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-areia-border/70">
                      <div className="hero-progress-fill h-full w-1/2 rounded-full bg-petroleo-600" />
                    </div>
                  </div>

                  <div className="hero-session-card mt-3.5 rounded-2xl border border-areia-border bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-salvia-700">
                          14:00 · presencial
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-petroleo-600">
                          Ana Clara S.
                        </p>
                      </div>
                      <span className="hero-dictate-btn inline-flex items-center gap-1 rounded-xl border border-terracota-200 bg-terracota-50 px-2.5 py-1.5 text-[11px] font-semibold text-terracota-700">
                        <Mic className="h-3 w-3 shrink-0" />
                        Ditar
                        <span
                          aria-hidden="true"
                          className="hero-wave-wrap inline-flex h-3 items-center gap-[2px] overflow-hidden"
                        >
                          <span className="hero-wave-bar h-full w-[2px] rounded-full bg-terracota-700" />
                          <span className="hero-wave-bar-2 h-full w-[2px] rounded-full bg-terracota-700" />
                          <span className="hero-wave-bar-3 h-full w-[2px] rounded-full bg-terracota-700" />
                        </span>
                      </span>
                    </div>
                    <div className="hero-retomar-box mt-3 rounded-xl bg-areia-soft px-3 py-2 text-xs text-petroleo-500">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-petroleo-600">Retomar</strong>
                        <span className="hero-retomar-saved text-[11px] font-semibold text-salvia-700 opacity-0">
                          · salvo
                        </span>
                      </div>
                      <p className="mt-0.5 leading-snug">
                        conversa sobre limites no trabalho e descanso.
                      </p>
                    </div>
                  </div>

                  <div className="hero-room-row mt-3 flex items-center justify-between rounded-2xl border border-areia-border/80 bg-areia/60 px-4 py-3 text-xs">
                    <span className="font-medium text-petroleo-500">
                      16:00 · Colega (presencial)
                    </span>
                    <span className="hero-room-badge inline-flex items-center gap-1.5 rounded-full bg-petroleo-100 px-2.5 py-0.5 font-semibold text-petroleo-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-petroleo-600" />
                      Sala ocupada
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Unified Pains → Solutions (no duplicate feature section) */}
        <section id="dores" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-petroleo-600 sm:text-4xl">
              O que trava a rotina do consultório e como o Traço Psi resolve.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-petroleo-500 sm:text-base">
              Seis situações reais de quem atende de forma autônoma, fecha
              pagamentos pelo WhatsApp e precisa manter o sigilo intacto.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PAINS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex flex-col overflow-hidden rounded-3xl border border-areia-border bg-white shadow-sm"
                >
                  <div className={`h-1.5 w-full ${TONE_DOT[item.tone]}`} />

                  <div className="p-6 pb-5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${TONE_STYLES[item.tone]}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span
                        className={`text-xs font-semibold ${TONE_LABEL[item.tone]}`}
                      >
                        {item.label}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-xl font-semibold leading-snug text-petroleo-600">
                      {item.hook}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-petroleo-500">
                      {item.pain}
                    </p>
                  </div>

                  <div
                    className={`mt-auto border-t p-6 pt-4 ${TONE_BAND[item.tone]}`}
                  >
                    <p
                      className={`flex items-center gap-1.5 text-xs font-semibold ${TONE_LABEL[item.tone]}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      No Traço Psi
                    </p>
                    <p className="mt-1 text-sm font-medium leading-snug text-petroleo-600">
                      {item.solution}
                    </p>
                    <div className="mt-3.5">{item.preview}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {EXTRA_BASICS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-3xl border border-areia-border bg-areia-soft/70 p-6"
                >
                  <div
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${TONE_STYLES[item.tone]}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-petroleo-600">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-petroleo-500">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Privacy highlight */}
        <section
          id="privacidade"
          className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24"
        >
          <div className="relative overflow-hidden rounded-3xl bg-petroleo-600 p-8 text-marfim shadow-md sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(109, 140, 126, 0.30) 0%, rgba(109, 140, 126, 0) 70%)",
              }}
            />
            <div className="relative z-10 grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-salvia-200">
                  <Lock className="h-4 w-4" />
                  Privacidade e sigilo clínico
                </div>
                <h2 className="mt-3 font-display text-3xl font-semibold leading-snug text-white sm:text-4xl">
                  Seus prontuários não viram treino de IA generativa.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-marfim/85 sm:text-base">
                  Os dados circulam criptografados (HTTPS) e ficam isolados por
                  conta no servidor: cada profissional acessa apenas os próprios
                  registros. Você pode baixar uma cópia completa sempre que
                  precisar para guarda documental exigida pelo CFP ou para
                  migrar de ferramenta.
                </p>
              </div>

              <ul className="space-y-3 lg:col-span-5">
                {[
                  "Criptografia em trânsito e isolamento estrito por conta (LGPD)",
                  "Sem envio de relatos clínicos para IAs generativas ou treinamento",
                  "Sala compartilhada exibe só “Sala ocupada” no presencial",
                  "Exportação completa dos seus dados a qualquer momento",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 text-sm text-white/95"
                  >
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-terracota-200" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Fit check */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-salvia-200 bg-salvia-50/70 p-7">
              <h3 className="font-display text-2xl font-semibold text-petroleo-600">
                Feito para você se...
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-petroleo-600">
                {[
                  "Atende de forma autônoma, online ou presencial",
                  "Resolve boa parte da rotina pelo celular entre sessões",
                  "Divide sala com colega e quer evitar conflito de horário",
                  "Precisa emitir recibos no Receita Saúde sem perder tempo",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-salvia-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-areia-border bg-areia-soft/75 p-7">
              <h3 className="font-display text-2xl font-semibold text-petroleo-600">
                Talvez não seja para você se...
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-petroleo-500">
                Você coordena uma clínica grande com dezenas de profissionais,
                recepção dedicada e faturamento complexo de convênios. O Traço
                Psi foi desenhado para manter a simplicidade do consultório
                individual ou compartilhado.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section
          id="planos"
          className="border-t border-areia-border/90 bg-white/75 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-petroleo-600 sm:text-4xl">
                Um único plano, sem recursos travados.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-petroleo-500 sm:text-base">
                Comece com <strong>30 dias grátis sem cartão</strong> e acesso
                completo. Depois, escolha apenas como prefere pagar.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {/* Mensal */}
              <div className="flex flex-col rounded-3xl border border-areia-border bg-marfim/60 p-7 shadow-sm">
                <p className="text-sm font-semibold text-petroleo-600">
                  Mensal
                </p>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-semibold text-petroleo-600">
                    R$ 39,90
                  </span>
                  <span className="text-sm text-petroleo-500">/mês</span>
                </div>
                <p className="mt-2 text-xs text-petroleo-500">
                  Todos os recursos liberados, sem fidelidade.
                </p>

                <ul className="mt-6 space-y-2.5 text-sm text-petroleo-600">
                  {[
                    "Pacientes e sessões ilimitados",
                    "Prontuário com ditado por voz",
                    "Agenda, sala compartilhada e modo discreto",
                    "Financeiro Pix e arquivo do Receita Saúde",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-salvia-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/"
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-areia-border bg-white px-5 py-3 text-sm font-semibold text-petroleo-600 shadow-sm transition hover:bg-areia-soft"
                >
                  Testar 30 dias grátis
                </Link>
              </div>

              {/* Anual */}
              <div className="relative flex flex-col overflow-hidden rounded-3xl border-2 border-petroleo-600/80 bg-white p-7 shadow-md">
                <div className="h-1.5 w-full bg-petroleo-600 absolute left-0 top-0" />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-petroleo-600">
                    Anual
                  </p>
                  <span className="rounded-full bg-salvia-100 px-3 py-1 text-[11px] font-semibold text-salvia-700">
                    2 meses grátis
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-semibold text-petroleo-600">
                    R$ 399
                  </span>
                  <span className="text-sm text-petroleo-500">/ano</span>
                </div>
                <p className="mt-2 text-xs text-salvia-700 font-medium">
                  Equivale a R$ 33,25/mês · mesmo plano completo.
                </p>

                <ul className="mt-6 space-y-2.5 text-sm text-petroleo-600">
                  {[
                    "Tudo do plano mensal, sem diferença de recursos",
                    "Pacientes e sessões ilimitados",
                    "Economia de R$ 79,80 por ano",
                    "Exportação completa sempre liberada",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-salvia-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/"
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-petroleo-700"
                >
                  Testar 30 dias grátis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Trust / cancellation guarantees */}
            <div className="mt-6 grid gap-3 rounded-3xl border border-areia-border bg-areia-soft/75 p-5 sm:grid-cols-3 sm:p-6">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-salvia-700" />
                <p className="text-xs leading-relaxed text-petroleo-600">
                  <strong>Garantia de 7 dias</strong> após o primeiro pagamento
                  (CDC).
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-terracota-600" />
                <p className="text-xs leading-relaxed text-petroleo-600">
                  <strong>Cancelamento em 1 clique</strong>, sem precisar mandar
                  e-mail ou abrir ticket.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Download className="mt-0.5 h-4 w-4 shrink-0 text-petroleo-600" />
                <p className="text-xs leading-relaxed text-petroleo-600">
                  <strong>Seus prontuários nunca ficam trancados:</strong> ao
                  expirar ou cancelar, a conta vira somente leitura com cópia
                  completa sempre liberada.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3 steps */}
        <section
          id="como-comecar"
          className="border-y border-areia-border/90 bg-areia-soft/75 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="font-display text-3xl font-semibold text-petroleo-600">
              Comece em três passos
            </h2>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="rounded-3xl border border-areia-border bg-white p-6 shadow-sm"
                >
                  <span className="font-display text-3xl font-semibold text-terracota-500">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-petroleo-600">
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

        {/* FAQ */}
        <section id="duvidas" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="text-center font-display text-3xl font-semibold text-petroleo-600 sm:text-4xl">
            Dúvidas frequentes
          </h2>

          <div className="mt-10 space-y-3">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-areia-border bg-white p-5 shadow-sm"
              >
                <h3 className="text-sm font-semibold text-petroleo-600 sm:text-base">
                  {item.q}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-petroleo-500">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Final warm CTA */}
        <section className="mx-auto max-w-3xl px-4 pb-16 pt-4 text-center sm:px-6 sm:pb-20">
          <div className="flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h2 className="mt-6 font-display text-3xl font-semibold text-petroleo-600 sm:text-4xl">
            Pronta para simplificar a rotina do consultório?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-petroleo-500 sm:text-base">
            Acesso completo por 30 dias sem cartão. Cancele em 1 clique quando
            quiser.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4">
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-8 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-petroleo-700 sm:w-auto"
            >
              Testar 30 dias grátis
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/questionario"
              className="text-xs font-medium text-petroleo-500 underline-offset-4 hover:text-petroleo-700 hover:underline"
            >
              Quer contar como funciona sua rotina? Responder questionário rápido
            </Link>
          </div>
        </section>

        {/* Brand origin note moved to the end so it never breaks Hero momentum */}
        <section className="border-t border-areia-border/90 bg-areia-soft/65 py-10">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 text-center sm:flex-row sm:text-left">
            <BrandLogo size="md" />
            <p className="text-xs leading-relaxed text-petroleo-500 sm:text-sm">
              <strong className="text-petroleo-600">Sobre o nome:</strong>{" "}
              <em>Traço Psi</em> nasce da referência psicanalítica ao{" "}
              <em>traço</em>, a marca singular de cada sujeito, unida à leveza
              de um espaço de cuidado longe da frieza dos sistemas hospitalares.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-areia-border bg-white/80 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-petroleo-500 sm:flex-row sm:px-6">
          <BrandLogo
            size="sm"
            showText
            subtitle="Cuidado, prontuários e gestão simples para a clínica psi."
          />
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-medium">
            <Link href="/" className="hover:text-petroleo-700">
              Acessar app
            </Link>
            <Link href="/instalar" className="hover:text-petroleo-700">
              Instalar no celular
            </Link>
            <Link href="/questionario" className="hover:text-petroleo-700">
              Questionário
            </Link>
            <Link href="/privacidade" className="hover:text-petroleo-700">
              Privacidade (LGPD)
            </Link>
            <Link href="/termos" className="hover:text-petroleo-700">
              Termos de Uso
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
