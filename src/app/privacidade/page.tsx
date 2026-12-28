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
              pessoais e dados sensíveis de saúde em conformidade com a Lei Geral
              de Proteção de Dados (Lei nº 13.709/2018 — LGPD).
            </span>
          </div>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              1. Papéis no tratamento de dados
            </h2>
            <p className="mt-1">
              O(a) psicólogo(a) usuário(a) da plataforma atua como{" "}
              <strong>Controlador(a)</strong> dos dados de seus pacientes (define
              finalidade, base legal e guarda). O <strong>Traço Psi</strong> atua
              como <strong>Operador</strong>, fornecendo a infraestrutura
              tecnológica de armazenamento e organização.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              2. Quais dados são tratados
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>Dados da conta profissional:</strong> nome, e-mail, CRP,
                cidade e chave Pix configurados nos ajustes.
              </li>
              <li>
                <strong>Dados dos pacientes inseridos pelo profissional:</strong>{" "}
                nome, contato, CPF (para recibos), data de nascimento, gênero
                (opcional), endereço/cidade, agenda, pagamentos e registros de
                sessão.
              </li>
              <li>
                <strong>Sala compartilhada (opcional):</strong> apenas dia da
                semana, horário e frequência presencial são compartilhados entre
                profissionais vinculados — nenhum nome de paciente ou prontuário.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3. Medidas de segurança adotadas
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>Tráfego protegido por criptografia HTTPS/TLS.</li>
              <li>
                Isolamento estrito entre contas via Row Level Security (RLS) no
                banco de dados.
              </li>
              <li>
                Criptografia em repouso <strong>AES-256-GCM</strong> aplicada no
                servidor aos dados do consultório antes da gravação no banco.
              </li>
              <li>
                Proteção contra tentativas repetidas de login (aviso e bloqueio
                temporário) e cabeçalhos HTTP de segurança.
              </li>
              <li>
                <strong>Sem uso de IA em nuvem:</strong> prontuários e registros
                de sessão não são enviados para modelos de inteligência artificial.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              4. Direitos do titular e exclusão
            </h2>
            <p className="mt-1">
              O profissional pode exportar uma cópia completa dos seus dados em
              formato <code>.json</code> a qualquer momento em{" "}
              <strong>Ajustes → Cópia de segurança</strong> e excluir pacientes ou
              solicitar a exclusão integral da conta pelo canal de suporte dentro
              do aplicativo.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-slate-900">
              5. Retenção e sigilo profissional
            </h2>
            <p className="mt-1">
              O cumprimento do prazo mínimo de guarda de prontuários (conforme
              resoluções vigentes do CFP) e a obtenção de consentimento dos
              pacientes cabem ao(à) profissional responsável. Recomendamos manter
              backups periódicos em local seguro.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
