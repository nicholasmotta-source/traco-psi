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
              2. Responsabilidade profissional e papéis na LGPD
            </h2>
            <p className="mt-1">
              O uso da plataforma não substitui o julgamento clínico nem as
              obrigações éticas do Conselho Federal de Psicologia (CFP). Para
              fins da LGPD, o(a) psicólogo(a) é o(a){" "}
              <strong>Controlador(a)</strong> dos dados pessoais e sensíveis de
              saúde de seus pacientes, e o Traço Psi atua como{" "}
              <strong>Operador</strong> da infraestrutura. Os modelos de
              documentos são editáveis e devem ser revisados pelo(a)
              profissional antes da emissão.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3. Segurança da conta, criptografia e guarda de 5 anos (CFP)
            </h2>
            <p className="mt-1">
              Os dados trafegam por <strong>HTTPS/TLS</strong>, ficam isolados
              por conta via <strong>Row Level Security (RLS)</strong> e são
              armazenados com criptografia em repouso{" "}
              <strong>AES-256-GCM</strong> no servidor. Por transparência: não
              se trata de criptografia ponta a ponta (zero-knowledge), pois a
              chave mestra permanece protegida em ambiente de servidor para
              permitir a exibição e sincronização dos dados quando você faz
              login. O(a) usuário(a) é responsável pela confidencialidade de sua
              senha e pela segurança dos dispositivos utilizados.
            </p>
            <p className="mt-2">
              Como o CFP exige a guarda mínima de prontuários por{" "}
              <strong>5 anos</strong>, recomendamos exportar periodicamente o
              backup local em <code>.json</code> ou o prontuário individual em{" "}
              <strong>PDF/JSON</strong>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              4. Planos, cobrança, renovação e garantia (CDC)
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>Período de teste:</strong> novos cadastros têm{" "}
                <strong>30 dias grátis</strong> com acesso completo, sem exigir
                cartão de crédito.
              </li>
              <li>
                <strong>Planos e renovação:</strong> após o teste, o uso
                contínuo ocorre por assinatura — plano mensal (
                <strong>R$ 39,90/mês</strong>) ou anual (
                <strong>R$ 399/ano</strong>) — com renovação automática
                enquanto não cancelada.
              </li>
              <li>
                <strong>Garantia de 7 dias (art. 49 do CDC):</strong> em até{" "}
                <strong>7 dias corridos</strong> após o primeiro pagamento,
                você pode desistir da assinatura e solicitar reembolso integral.
              </li>
              <li>
                <strong>Cancelamento em 1 clique e reembolso:</strong> você pode
                cancelar a qualquer momento para interromper cobranças futuras.
                Após o prazo de 7 dias, no plano mensal o acesso permanece ativo
                até o fim do ciclo pago; no plano anual, o cancelamento evita a
                próxima renovação, sem reembolso proporcional do período já
                iniciado, salvo disposição legal em contrário.
              </li>
              <li>
                <strong>Reajuste de preço:</strong> eventual alteração de valor
                será comunicada com antecedência mínima de{" "}
                <strong>30 dias</strong> por e-mail antes de valer para novas
                renovações.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              5. Cancelamento, inatividade e exclusão de dados
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>Exclusão a pedido:</strong> a remoção definitiva da
                conta solicitada pelo canal de suporte ocorre em até{" "}
                <strong>15 dias úteis</strong> da base ativa.
              </li>
              <li>
                <strong>Cancelamento ou não renovação de assinatura:</strong> a
                conta entra em <strong>modo somente leitura</strong> por{" "}
                <strong>90 dias</strong> com download de backup liberado. Após
                avisos prévios por e-mail (30 e 7 dias antes), os dados são
                excluídos definitivamente da base ativa.
              </li>
              <li>
                <strong>Inatividade:</strong> contas gratuitas sem login por{" "}
                <strong>12 meses</strong> seguidos também podem ser excluídas
                definitivamente após aviso prévio por e-mail.
              </li>
            </ul>
            <p className="mt-2">
              Após a exclusão definitiva, a guarda legal de prontuários pelo
              prazo mínimo do CFP continua sendo responsabilidade exclusiva do(a)
              profissional.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              6. Ditado por voz opcional e uso adequado
            </h2>
            <p className="mt-1">
              O recurso opcional <strong>Ditar</strong> utiliza o reconhecimento
              de voz nativo do navegador ou sistema operacional (Google, Apple
              ou Microsoft), sem gravação de áudio pelo Traço Psi. É vedado
              utilizar o sistema para fins ilícitos, tentar acessar dados de
              terceiros, explorar vulnerabilidades ou compartilhar credenciais.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              7. Disponibilidade e limitação de responsabilidade
            </h2>
            <p className="mt-1">
              Empregamos boas práticas técnicas para manter a plataforma estável,
              mas não há garantia de disponibilidade ininterrupta 100% do tempo.
              O Traço Psi não responde por indisponibilidades causadas por
              manutenções programadas, falhas de internet do(a) usuário(a) ou
              instabilidades de provedores terceiros (como hospedagem, banco de
              dados e gateway de pagamento). A conferência fiscal, tributária e
              a veracidade dos dados exportados para o{" "}
              <strong>Receita Saúde / Carnê-Leão Web</strong> (como CPF, datas e
              valores) são de responsabilidade exclusiva do(a) profissional.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              8. Propriedade intelectual, legislação e foro
            </h2>
            <p className="mt-1">
              O código-fonte, a marca, a identidade visual e a interface
              pertencem ao <strong>Traço Psi</strong>. Os dados clínicos,
              cadastrais e financeiros inseridos pertencem exclusivamente ao(à)
              profissional e aos respectivos titulares, com exportação liberada
              enquanto a conta estiver ativa ou durante o período de carência
              pós-cancelamento. Estes termos são regidos pela legislação
              brasileira, elegendo-se o foro da comarca de{" "}
              <strong>Santa Maria / RS</strong>, ressalvado o foro do domicílio
              do consumidor quando aplicável.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              9. Alterações destes termos
            </h2>
            <p className="mt-1">
              Estes termos podem ser atualizados para refletir melhorias de
              segurança ou adequações legais (incluindo termos comerciais quando
              aplicáveis). A versão vigente estará sempre disponível nesta
              página.
            </p>
          </section>

          <section className="rounded-2xl border border-areia-border bg-slate-50/70 p-4 text-xs text-slate-700">
            <h2 className="text-sm font-semibold text-slate-900">
              10. Identificação do fornecedor e suporte
            </h2>
            <p className="mt-1.5">
              <strong>Responsável legal:</strong> 53.025.166 NICHOLAS DA MOTTA
              <br />
              <strong>CNPJ:</strong> 53.025.166/0001-29
              <br />
              <strong>Cidade/UF:</strong> Santa Maria / RS
              <br />
              <strong>E-mail de suporte:</strong>{" "}
              <a
                href="mailto:traco.clinica.psi@gmail.com"
                className="font-medium text-petroleo-600 hover:underline"
              >
                traco.clinica.psi@gmail.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
