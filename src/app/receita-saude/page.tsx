import Link from "next/link";

export const metadata = {
  title: "Traço Psi · Receita Saúde Offline",
  description:
    "Baixe o aplicativo offline do Traço Psi para conciliar atendimentos e extrato bancário e gerar o CSV oficial do Receita Saúde.",
};

export default function ReceitaSaudeDownloadPage() {
  return (
    <main className="min-h-screen bg-[#F6F3EC] text-[#1C2626] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-[#E4DED2] rounded-3xl p-8 sm:p-10 shadow-sm text-center">
        <div className="flex justify-center mb-5">
          <img
            src="/icon.svg"
            alt="Logo Traço Psi"
            width={64}
            height={64}
            className="rounded-2xl shadow-sm"
          />
        </div>

        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F766E] mb-2">
          Ferramenta para Windows · 100% Offline
        </p>

        <h1 className="font-serif text-3xl font-bold text-[#143B3D] tracking-tight">
          Traço Psi · Receita Saúde
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#4B5B5B]">
          Concilie sua planilha de atendimentos com o extrato bancário e gere o
          arquivo CSV no padrão oficial da Receita Federal (v2.1) — tudo salvo
          direto no seu computador.
        </p>

        <a
          href="/downloads/Traco-Psi-Receita-Saude.exe"
          download="Traco-Psi-Receita-Saude.exe"
          className="mt-7 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1B4D4F] hover:bg-[#143B3D] text-white font-semibold text-base px-6 py-4 transition shadow-md"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Baixar para Windows
        </a>

        <p className="mt-3 text-xs text-[#768484]">
          Traco-Psi-Receita-Saude.exe · 29,6 MB · Windows 10 e 11
        </p>

        <div className="mt-6 rounded-2xl bg-[#FAF8F4] border border-[#E4DED2] p-4 text-left text-xs text-[#4B5B5B] leading-relaxed">
          <strong className="text-[#143B3D]">Primeira execução:</strong> se o
          Windows mostrar o aviso <em>“O Windows protegeu o computador”</em>,
          clique em <strong>Mais informações</strong> e depois em{" "}
          <strong>Executar assim mesmo</strong>.
        </div>

        <div className="mt-6 pt-5 border-t border-[#EFEBE2]">
          <Link
            href="/"
            className="text-xs font-semibold text-[#1B4D4F] hover:underline"
          >
            Voltar para o Traço Psi
          </Link>
        </div>
      </div>
    </main>
  );
}
