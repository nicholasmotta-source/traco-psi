import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function TermosPage() {
  return (
    <div className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-3xl rounded-3xl border border-areia-border bg-white/95 p-6 shadow-sm sm:p-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-petroleo-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Traço Psi
        </Link>

        <div className="mt-5 flex items-center gap-3">
          <BrandLogo size="sm" />
          <div>
            <h1 className="font-display text-3xl font-semibold text-slate-900">
              Termos de Uso
            </h1>
            <p className="text-xs text-slate-500">
              Última atualização: dezembro de 2026
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              1. Objeto do serviço
            </h2>
            <p className="mt-1">
              O <strong>Traço Psi</strong> é uma ferramenta de organização de
              agenda, pacientes, registros de sessão, documentos e fechamento
              financeiro voltada a psicólogos(as) e profissionais da clínica.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              2. Responsabilidade profissional
            </h2>
            <p className="mt-1">
              O uso da plataforma não substitui o julgamento clínico nem as
              obrigações éticas do Conselho Federal de Psicologia (CFP). Os
              modelos de documentos disponibilizados são editáveis e devem ser
              revisados pelo(a) profissional antes da emissão.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3. Segurança da conta e backups
            </h2>
            <p className="mt-1">
              O(a) usuário(a) é responsável por manter a confidencialidade de sua
              senha e por utilizar dispositivos seguros. Embora realizemos
              armazenamento em nuvem com criptografia em repouso, recomendamos
              exportar periodicamente o backup em formato <code>.json</code>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              4. Uso adequado
            </h2>
            <p className="mt-1">
              É vedado utilizar o sistema para fins ilícitos, tentar acessar dados
              de terceiros, explorar vulnerabilidades ou compartilhar credenciais
              de acesso.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              5. Alterações destes termos
            </h2>
            <p className="mt-1">
              Estes termos podem ser atualizados para refletir melhorias de
              segurança ou adequações legais. A versão vigente estará sempre
              disponível nesta página.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
