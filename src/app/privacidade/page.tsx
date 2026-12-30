import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function PrivacidadePage() {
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
              Política de Privacidade (LGPD)
            </h1>
            <p className="text-xs text-slate-500">
              Última atualização: dezembro de 2026
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Este documento descreve como o <strong>Traço Psi</strong> trata dados
              pessoais e <strong>dados pessoais sensíveis de saúde</strong> (art.
              5º, II e art. 11 da Lei nº 13.709/2018 — LGPD).
            </span>
          </div>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              1. Papéis na LGPD (Controlador vs. Operador)
            </h2>
            <p className="mt-1">
              <strong>Para os dados dos pacientes inseridos na plataforma:</strong>{" "}
              o(a) psicólogo(a) é o(a) <strong>Controlador(a)</strong> (decide o
              que registra, exporta e apaga, bem como a base legal e o
              consentimento), e o <strong>Traço Psi</strong> atua exclusivamente
              como <strong>Operador</strong>, fornecendo a infraestrutura segura
              de armazenamento e organização.
            </p>
            <p className="mt-2">
              <strong>
                Para os dados cadastrais e de cobrança da própria conta
                profissional
              </strong>{" "}
              (nome, e-mail, CRP, CPF, chave Pix e faturamento): o{" "}
              <strong>Traço Psi</strong> atua como <strong>Controlador</strong>,
              responsável pela gestão da conta, suporte e comunicações do
              serviço.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              2. Quais dados são tratados
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>Dados da conta profissional:</strong> nome, e-mail, CRP,
                CPF (para Receita Saúde), cidade e chave Pix configurados nos
                ajustes.
              </li>
              <li>
                <strong>
                  Dados dos pacientes inseridos pelo profissional (inclui dados
                  sensíveis de saúde):
                </strong>{" "}
                nome, contato, CPF (para recibos), data de nascimento, gênero
                (opcional), endereço/cidade, agenda, pagamentos e registros de
                sessão/prontuário.
              </li>
              <li>
                <strong>Sala compartilhada (opcional):</strong> apenas dia da
                semana, horário e frequência presencial são compartilhados entre
                profissionais vinculados — nenhum nome de paciente, anotação ou
                valor é exibido.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3. Criptografia, isolamento e acesso técnico
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>Em trânsito:</strong> todo o tráfego entre seu
                dispositivo e nossos servidores é protegido por criptografia{" "}
                <strong>HTTPS/TLS</strong>.
              </li>
              <li>
                <strong>Em repouso:</strong> os dados do consultório e
                prontuários não ficam em texto puro no banco — são gravados com
                criptografia <strong>AES-256-GCM</strong> aplicada no servidor.
                Por transparência: não se trata de criptografia ponta a ponta
                (zero-knowledge), pois a chave mestra permanece protegida em
                ambiente de servidor para permitir a exibição e sincronização dos
                dados quando você faz login.
              </li>
              <li>
                <strong>Isolamento entre contas:</strong> o controle de acesso é
                feito diretamente no banco de dados por meio de{" "}
                <strong>Row Level Security (RLS)</strong> estrito vinculado à
                conta autenticada.
              </li>
              <li>
                <strong>Acesso interno e suboperadores:</strong> utilizamos a{" "}
                <strong>Vercel</strong> (hospedagem e funções de servidor) e o{" "}
                <strong>Supabase</strong> (autenticação e banco de dados) como
                suboperadores de infraestrutura. Quando houver cobrança ativa, o
                processamento financeiro será feito por gateway de pagamento
                parceiro (como suboperador) — o Traço Psi não armazena dados
                completos de cartão de crédito. O acesso técnico administrativo
                ao banco é restrito à manutenção de segurança, operação do
                serviço ou solicitação expressa do(a) profissional.
              </li>
              <li>
                <strong>Transferência internacional (LGPD art. 33):</strong>{" "}
                mesmo com o banco configurado em região adequada, parte da
                infraestrutura técnica (execução em nuvem, autenticação, CDN e
                logs operacionais da Vercel e do Supabase) pode processar dados
                fora do Brasil, sob padrões contratuais e técnicos internacionais
                de segurança.
              </li>
              <li>
                <strong>Segurança de login:</strong> proteção contra tentativas
                repetidas de acesso (bloqueio temporário) e cabeçalhos HTTP de
                segurança.
              </li>
              <li>
                <strong>Incidentes de segurança (LGPD art. 48):</strong> caso
                ocorra incidente de segurança relevante com risco ou dano aos
                dados tratados, o Traço Psi comunicará o(a) profissional
                (Controlador(a)) em prazo razoável, com as informações técnicas
                disponíveis, para que sejam adotadas as providências cabíveis
                junto aos pacientes e à ANPD.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3.1. Cookies e armazenamento local
            </h2>
            <p className="mt-1">
              O Traço Psi utiliza apenas cookies e armazenamento local do
              navegador <strong>estritamente necessários</strong> para manter
              sua sessão autenticada, preferências de uso e o funcionamento do
              aplicativo web/PWA. Não utilizamos cookies de publicidade nem
              rastreadores comportamentais de terceiros.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              4. Uso de IA e ditado por voz opcional
            </h2>
            <p className="mt-1">
              O Traço Psi <strong>não envia prontuários ou registros salvos
              para modelos de inteligência artificial</strong> em nuvem nem os
              utiliza para treinamento. O botão <strong>Ditar</strong> nos
              registros de sessão é <strong>opcional</strong> e utiliza a API
              nativa de reconhecimento de voz do próprio navegador ou aparelho
              (serviço fornecido por <strong>Google, Apple ou Microsoft</strong>,
              conforme o dispositivo). O Traço Psi não grava nem armazena o
              áudio; apenas o texto retornado é salvo quando você clica em{" "}
              <em>Salvar</em>. Se preferir não enviar áudio a terceiros, basta
              digitar normalmente.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              5. Portabilidade e prazos de exclusão definitiva
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>Exportação a qualquer momento:</strong> você pode baixar
                o backup completo em <code>.json</code> (em{" "}
                <strong>Ajustes → Cópia de segurança</strong>) e também exportar
                o prontuário de um único paciente em <strong>PDF</strong> ou{" "}
                <strong>JSON</strong> (com opção de omitir notas privadas).
              </li>
              <li>
                <strong>Exclusão a pedido (LGPD):</strong> ao solicitar a
                exclusão integral da conta pelo canal de suporte, seus dados são
                excluídos definitivamente da base ativa em até{" "}
                <strong>15 dias úteis</strong> (eventuais backups automáticos da
                infraestrutura expiram conforme o ciclo do provedor, em regra
                entre 7 e 30 dias).
              </li>
              <li>
                <strong>Assinatura cancelada ou não renovada:</strong> a conta
                permanece em <strong>modo somente leitura</strong> por{" "}
                <strong>90 dias</strong>, com download de backups liberado.
                Enviamos avisos prévios por e-mail (<strong>30 dias</strong> e{" "}
                <strong>7 dias antes</strong>) e, sem renovação, os dados são
                excluídos definitivamente da base ativa após esse período.
              </li>
              <li>
                <strong>Contas gratuitas inativas:</strong> contas sem assinatura
                ativa e sem login por <strong>12 meses</strong> seguidos também
                estão sujeitas à exclusão definitiva, sempre após aviso prévio
                por e-mail.
              </li>
            </ul>
            <p className="mt-2">
              <strong>Pedidos diretos de pacientes (art. 18 da LGPD):</strong>{" "}
              os direitos de confirmação, acesso, correção ou exclusão referentes
              a dados de pacientes devem ser exercidos diretamente junto ao(à)
              psicólogo(a) responsável (Controlador(a)). Caso um paciente envie
              solicitação diretamente ao Traço Psi, ela será redirecionada ao(à)
              profissional — não realizamos exclusão unilateral de prontuários,
              inclusive em respeito ao dever legal de guarda de 5 anos do CFP.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              6. Guarda mínima de 5 anos (CFP) e backup local
            </h2>
            <p className="mt-1">
              As normas do Conselho Federal de Psicologia (CFP) exigem a guarda
              de prontuários por, no mínimo, <strong>5 anos</strong>. Por isso,
              o Traço Psi facilita o download do backup local completo (
              <code>.json</code>) e da exportação individual por paciente (PDF ou
              JSON). Após o encerramento da conta ou término do período de
              carência pós-cancelamento, a guarda legal pelo prazo mínimo
              permanece sob responsabilidade exclusiva do(a) profissional.
            </p>
          </section>

          <section className="rounded-2xl border border-areia-border bg-slate-50/70 p-4 text-xs text-slate-700">
            <h2 className="text-sm font-semibold text-slate-900">
              7. Identificação do Operador e canal de privacidade/suporte
            </h2>
            <p className="mt-1.5">
              <strong>Responsável legal:</strong> 53.025.166 NICHOLAS DA MOTTA
              <br />
              <strong>CNPJ:</strong> 53.025.166/0001-29
              <br />
              <strong>Cidade/UF:</strong> Santa Maria / RS
              <br />
              <strong>E-mail de suporte e privacidade (LGPD):</strong>{" "}
              <a
                href="mailto:traco.clinica.psi@gmail.com"
                className="font-medium text-petroleo-600 hover:underline"
              >
                traco.clinica.psi@gmail.com
              </a>
            </p>
            <p className="mt-2 text-[11px] text-slate-500">
              Você também pode enviar solicitações pelo canal de suporte dentro
              do aplicativo (em <strong>Ajustes → Suporte e sugestões</strong>).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
