"use client";

import { useRef, useState } from "react";
import { Check, Lock, Mic, MicOff, NotebookPen, X } from "lucide-react";
import { Session } from "@/lib/types";
import { formatName, formatShortDate } from "@/lib/utils";

interface SessionRecordModalProps {
  session: Session;
  patientName: string;
  discreet: boolean;
  onClose: () => void;
  onSave: (updated: Session) => void;
}

type FieldKey =
  | "summary"
  | "followUps"
  | "agreements"
  | "procedures"
  | "privateNote";

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (
    ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }
  ) => void;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SessionRecordModal({
  session,
  patientName,
  discreet,
  onClose,
  onSave,
}: SessionRecordModalProps) {
  const [summary, setSummary] = useState(session.summary || session.quickNote || "");
  const [followUpsText, setFollowUpsText] = useState(
    (session.followUps || []).join("\n")
  );
  const [agreementsText, setAgreementsText] = useState(
    (session.agreements || []).join("\n")
  );
  const [proceduresText, setProceduresText] = useState(
    (session.procedures || []).join("\n")
  );
  const [privateNote, setPrivateNote] = useState(session.privateNote || "");
  const [listeningField, setListeningField] = useState<FieldKey | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const appendTranscript = (field: FieldKey, transcript: string) => {
    const clean = transcript.trim();
    if (!clean) return;
    const appendLine = (prev: string) => (prev.trim() ? `${prev}\n${clean}` : clean);
    const appendText = (prev: string) => (prev.trim() ? `${prev} ${clean}` : clean);

    if (field === "summary") setSummary(appendText);
    if (field === "followUps") setFollowUpsText(appendLine);
    if (field === "agreements") setAgreementsText(appendLine);
    if (field === "procedures") setProceduresText(appendLine);
    if (field === "privateNote") setPrivateNote(appendText);
  };

  const toggleVoiceFor = (field: FieldKey) => {
    setSpeechError(null);

    if (listeningField === field && recognitionRef.current) {
      recognitionRef.current.stop();
      setListeningField(null);
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setSpeechError(
        "Ditado por voz não está disponível neste navegador. Use Chrome ou Edge."
      );
      return;
    }

    const rec = new SR();
    rec.lang = "pt-BR";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const lastIdx = ev.results.length - 1;
      const transcript = ev.results[lastIdx]?.[0]?.transcript || "";
      appendTranscript(field, transcript);
    };
    rec.onerror = (ev) => {
      const code = ev?.error || "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        setSpeechError(
          "Permissão de microfone bloqueada. Clique no cadeado/ícone ao lado do endereço e permita o microfone para traco-psi.vercel.app."
        );
      } else if (code === "audio-capture") {
        setSpeechError(
          "Nenhum microfone disponível (ou ele está em uso por outro app)."
        );
      } else if (code === "network") {
        setSpeechError(
          "O serviço de ditado do navegador falhou por rede (comum no Brave/Vivaldi ou conexões restritas). Teste no Chrome/Edge ou use o microfone do teclado no celular."
        );
      } else if (code === "no-speech") {
        setSpeechError(
          "Nenhuma fala detectada. Tente clicar em Ditar novamente e falar perto do microfone."
        );
      } else {
        setSpeechError(
          `Não foi possível acessar o microfone${code ? ` (${code})` : ""}.`
        );
      }
      setListeningField(null);
    };
    rec.onend = () => setListeningField(null);
    recognitionRef.current = rec;
    setListeningField(field);
    try {
      rec.start();
    } catch {
      setSpeechError("Não foi possível iniciar o ditado neste navegador.");
      setListeningField(null);
    }
  };

  const toLines = (txt: string) =>
    txt
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    onSave({
      ...session,
      status: session.status === "agendada" ? "realizada" : session.status,
      quickNote: summary.trim() || undefined,
      summary: summary.trim() || undefined,
      agreements: toLines(agreementsText),
      followUps: toLines(followUpsText),
      procedures: toLines(proceduresText),
      privateNote: privateNote.trim() || undefined,
      recordedAt: new Date().toISOString(),
    });
    onClose();
  };

  const VoiceButton = ({ field }: { field: FieldKey }) => {
    const active = listeningField === field;
    return (
      <button
        type="button"
        onClick={() => toggleVoiceFor(field)}
        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
          active
            ? "bg-rose-500 text-white shadow-sm"
            : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
        }`}
      >
        {active ? (
          <>
            <MicOff className="h-3 w-3" />
            Ouvindo...
          </>
        ) : (
          <>
            <Mic className="h-3 w-3" />
            Ditar
          </>
        )}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white bg-white p-5 shadow-2xl scrollbar-thin sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <NotebookPen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-slate-900">
                Registrar sessão
              </h3>
              <p className="text-xs text-slate-500">
                {formatName(patientName, discreet)} ·{" "}
                {formatShortDate(session.date)} às {session.time} ·{" "}
                {session.modality}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {speechError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {speechError}
          </div>
        )}

        <p className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
          O botão <strong>Ditar</strong> é opcional e usa o reconhecimento de voz
          nativo do seu navegador/aparelho (Google, Apple ou Microsoft). O Traço
          Psi não grava o áudio nem envia prontuários salvos para IA. Se preferir,
          basta digitar.
        </p>

        {/* Campos essenciais com ditado individual */}
        <div className="mt-4 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800">
                Resumo da sessão
              </label>
              <VoiceButton field="summary" />
            </div>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Síntese objetiva do atendimento..."
              className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-amber-800">
                  Para retomar na próxima
                </label>
                <VoiceButton field="followUps" />
              </div>
              <textarea
                rows={3}
                value={followUpsText}
                onChange={(e) => setFollowUpsText(e.target.value)}
                placeholder="Um item por linha..."
                className="w-full rounded-2xl border border-amber-200 bg-amber-50/40 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-emerald-800">
                  Combinados
                </label>
                <VoiceButton field="agreements" />
              </div>
              <textarea
                rows={3}
                value={agreementsText}
                onChange={(e) => setAgreementsText(e.target.value)}
                placeholder="Um item por linha..."
                className="w-full rounded-2xl border border-emerald-200 bg-emerald-50/40 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800">
                Procedimentos / técnicas
              </label>
              <VoiceButton field="procedures" />
            </div>
            <textarea
              rows={2}
              value={proceduresText}
              onChange={(e) => setProceduresText(e.target.value)}
              placeholder="Ex.: Escuta acolhedora, exercício de respiração..."
              className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Lock className="h-3.5 w-3.5" />
                Anotação privada (opcional)
              </label>
              <VoiceButton field="privateNote" />
            </div>
            <textarea
              rows={2}
              value={privateNote}
              onChange={(e) => setPrivateNote(e.target.value)}
              placeholder="Observações pessoais sobre a sessão..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-105"
          >
            <Check className="h-4 w-4" />
            Salvar registro
          </button>
        </div>
      </form>
    </div>
  );
}
