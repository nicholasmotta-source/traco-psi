"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, FileText, Printer } from "lucide-react";
import { AppData } from "@/lib/types";
import { formatCurrency, maskCpf } from "@/lib/utils";

type DocTemplateId =
  | "declaracao"
  | "atestado"
  | "contrato"
  | "consentimento_online"
  | "recibo";

interface DocumentsViewProps {
  data: AppData;
  discreet: boolean;
  onCopyText: (text: string, label: string) => void;
}

const TEMPLATES: Array<{ id: DocTemplateId; label: string; desc: string }> = [
  {
    id: "declaracao",
    label: "Declaração de comparecimento",
    desc: "Comprova presença do paciente na sessão.",
  },
  {
    id: "atestado",
    label: "Atestado psicológico",
    desc: "Modelo base para justificativa ou afastamento.",
  },
  {
    id: "contrato",
    label: "Contrato terapêutico",
    desc: "Honorários, duração, faltas e sigilo profissional.",
  },
  {
    id: "consentimento_online",
    label: "Termo de atendimento online",
    desc: "Consentimento para sessões por videochamada.",
  },
  {
    id: "recibo",
    label: "Recibo de pagamento",
    desc: "Recibo simples com CPF, valor e CRP.",
  },
];

export function DocumentsView({
  data,
  discreet,
  onCopyText,
}: DocumentsViewProps) {
  const [templateId, setTemplateId] = useState<DocTemplateId>("declaracao");
  const [patientId, setPatientId] = useState(
    data.patients.find((p) => p.status === "ativo")?.id ||
      data.patients[0]?.id ||
      ""
  );
  const [sessionDate, setSessionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [sessionTime, setSessionTime] = useState("10:00");
  const [draft, setDraft] = useState("");

  const patient = data.patients.find((p) => p.id === patientId) || null;

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    []
  );

  const sessionDateFormatted = useMemo(() => {
    if (!sessionDate) return todayFormatted;
    return new Date(`${sessionDate}T12:00:00`).toLocaleDateString("pt-BR");
  }, [sessionDate, todayFormatted]);

  const generated = useMemo(() => {
    const pName = patient?.name || "[Nome do(a) paciente]";
    const pCpf = patient?.cpf ? maskCpf(patient.cpf) : "[CPF]";
    const fee = formatCurrency(patient?.fee || data.settings.defaultFee);
    const prof = data.settings.practitionerName || "[Seu nome]";
    const crp = data.settings.crp || "[CRP]";
    const city = data.settings.city || "[Cidade]";
    const duration = data.settings.sessionDuration || 50;
    const footer = `\n\n${city}, ${todayFormatted}.\n\n_________________________________________\n${prof}\nPsicólogo(a) · CRP ${crp}`;

    switch (templateId) {
      case "declaracao":
        return `DECLARAÇÃO DE COMPARECIMENTO\n\nDeclaro, para os devidos fins, que ${pName} (CPF ${pCpf}) compareceu a atendimento psicológico realizado no dia ${sessionDateFormatted}, no horário das ${sessionTime}, com duração aproximada de ${duration} minutos.${footer}`;
      case "atestado":
        return `ATESTADO PSICOLÓGICO\n\nAtesto, para os fins que se fizerem necessários, que ${pName} (CPF ${pCpf}) encontra-se em acompanhamento psicológico sob minha responsabilidade profissional, necessitando de [descrever finalidade / período].\n\nEste documento é emitido em conformidade com o Código de Ética Profissional do Psicólogo.${footer}`;
      case "contrato":
        return `CONTRATO DE PRESTAÇÃO DE SERVIÇOS PSICOLÓGICOS\n\nPartes: ${prof} (CRP ${crp}) e ${pName} (CPF ${pCpf}).\n\n1. OBJETO: Atendimento psicológico com sessões de ${duration} minutos, em frequência acordada entre as partes.\n2. HONORÁRIOS: ${fee} por sessão, com pagamento via Pix (${data.settings.pixKey || "[chave Pix]"}) ou conforme fechamento mensal.\n3. FALTAS E REMARCAÇÕES: Cancelamentos ou remarcações devem ser avisados com pelo menos 24 horas de antecedência. Faltas sem aviso prévio poderão ser cobradas.\n4. SIGILO: Todas as informações compartilhadas são protegidas pelo sigilo profissional previsto no Código de Ética do CFP.${footer}`;
      case "consentimento_online":
        return `TERMO DE CONSENTIMENTO PARA ATENDIMENTO ONLINE\n\nEu, ${pName} (CPF ${pCpf}), declaro estar ciente e de acordo com a realização dos atendimentos psicológicos na modalidade online (por videochamada), conduzidos por ${prof} (CRP ${crp}).\n\nComprometo-me a buscar um ambiente privado, seguro e com conexão estável durante as sessões, estando ciente das normas de sigilo e ética profissional.${footer}`;
      case "recibo":
        return `RECIBO DE ATENDIMENTO PSICOLÓGICO\n\nRecebi de ${pName} (CPF ${pCpf}) a importância de ${fee}, referente à prestação de serviços psicológicos na data de ${sessionDateFormatted}.\n\nPara maior clareza, firmo o presente recibo.${footer}`;
    }
  }, [templateId, patient, data.settings, sessionDateFormatted, sessionTime, todayFormatted]);

  useEffect(() => {
    setDraft(generated);
  }, [generated]);

  const handlePrint = () => {
    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) return;
    const escaped = draft
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    win.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Documento — Traço Psi</title><style>body{font-family:Georgia,serif;padding:48px;color:#1e293b;line-height:1.7;white-space:pre-wrap;max-width:680px;margin:0 auto;}@media print{body{padding:24px;}}</style></head><body>${escaped}</body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
          Documentos
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Modelos prontos preenchidos automaticamente com os dados do paciente e do seu CRP.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Seleção de modelo */}
        <div className="space-y-2">
          {TEMPLATES.map((t) => {
            const active = templateId === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTemplateId(t.id)}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? "border-petroleo-600 bg-petroleo-50 shadow-sm"
                    : "border-slate-200/80 bg-white hover:border-petroleo-200"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    active
                      ? "bg-petroleo-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <FileText className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{t.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Editor e ações */}
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                {data.settings.clientTerm}
              </label>
              <select
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {data.patients.length === 0 ? (
                  <option value="">Sem pacientes cadastrados</option>
                ) : (
                  data.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {discreet ? "Paciente" : p.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Data
              </label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Horário
              </label>
              <input
                type="time"
                value={sessionTime}
                onChange={(e) => setSessionTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Texto do documento (editável antes de emitir)
            </label>
            <textarea
              rows={13}
              value={discreet ? "Oculto no modo discreto." : draft}
              disabled={discreet}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-4 font-serif text-sm leading-relaxed text-slate-800 focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={discreet}
              onClick={() => onCopyText(draft, "Documento copiado!")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Copy className="h-4 w-4" />
              Copiar texto
            </button>
            <button
              type="button"
              disabled={discreet}
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl bg-petroleo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-petroleo-700 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              Imprimir / Salvar PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
