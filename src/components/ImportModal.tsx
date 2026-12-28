"use client";

import { useMemo, useRef, useState } from "react";
import { Upload, X, CheckCircle2 } from "lucide-react";
import { AppData, Patient, PatientStatus, PaymentRecord } from "@/lib/types";
import { generateId, toISODate } from "@/lib/utils";

interface ImportModalProps {
  data: AppData;
  onClose: () => void;
  onImportBoth: (patients: Patient[], payments: PaymentRecord[]) => void;
}

function splitRow(line: string): string[] {
  const trimmed = line.replace(/\r$/, "");
  if (!trimmed.trim()) return [];
  if (trimmed.includes("\t")) return trimmed.split("\t").map((c) => c.trim());
  if (trimmed.includes(";"))
    return trimmed.split(";").map((c) => c.trim().replace(/^"|"$/g, ""));
  return trimmed.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
}

/** Extrai valor numérico mesmo com texto extra ("540 (3 sessões)", "R$ 1,440.00", "200,00", "600/mês"). */
function parseMoney(raw: string): number {
  if (!raw) return 0;
  const match = raw.match(/\d[\d.,]*/);
  if (!match) return 0;
  let numStr = match[0];
  const lastComma = numStr.lastIndexOf(",");
  const lastDot = numStr.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    // Ex.: 1,440.00 (US) ou 1.440,00 (BR)
    if (lastDot > lastComma) {
      numStr = numStr.replace(/,/g, "");
    } else {
      numStr = numStr.replace(/\./g, "").replace(",", ".");
    }
  } else if (lastComma > -1) {
    numStr = numStr.replace(",", ".");
  }
  const n = Number(numStr);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function parsePatientStatus(raw: string): PatientStatus {
  const v = raw.toLowerCase().trim();
  if (!v) return "ativo";
  if (v.includes("espera")) return "espera";
  if (v.includes("paus") || v.includes("parou")) return "pausa";
  if (
    v.includes("alta") ||
    v.includes("baixa") ||
    v.includes("inativ") ||
    v.includes("desist")
  ) {
    return "alta";
  }
  return "ativo";
}

function findCol(headers: string[], keywords: string[]): number {
  return headers.findIndex((h) => keywords.some((k) => h.includes(k)));
}

interface SheetEntry {
  name: string;
  text: string;
  enabled: boolean;
}

export function ImportModal({ data, onClose, onImportBoth }: ImportModalProps) {
  const [step, setStep] = useState<"upload" | "review">("upload");
  const [rawText, setRawText] = useState("");
  const [sheets, setSheets] = useState<SheetEntry[]>([]);
  const [excludedPatientIds, setExcludedPatientIds] = useState<Set<string>>(
    () => new Set()
  );
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => {
    const newPatients: Patient[] = [];
    const newPayments: PaymentRecord[] = [];
    const sources =
      sheets.length > 0
        ? sheets.filter((s) => s.enabled).map((s) => s.text)
        : rawText.trim()
          ? [rawText]
          : [];
    if (sources.length === 0) return { newPatients, newPayments };

    const today = toISODate(new Date());
    const currentMonth = today.slice(0, 7);
    const knownByName = new Map<string, Patient>();
    for (const p of data.patients) {
      knownByName.set(p.name.trim().toLowerCase(), p);
    }

    for (const sourceText of sources) {
      const lines = sourceText
        .split(/\r?\n/)
        .map((l) => l.replace(/\r$/, ""))
        .filter((l) => l.trim().length > 0);
      if (lines.length === 0) continue;

      let headerRowIdx = -1;
      let headerCols: string[] = [];
      for (let i = 0; i < Math.min(lines.length, 10); i++) {
        const cols = splitRow(lines[i]).map((c) => c.toLowerCase().trim());
        const score = [
          cols.some((c) => c === "nome" || c.includes("paciente") || c.includes("cliente")),
          cols.some((c) => c.includes("tel") || c.includes("whats") || c.includes("cel")),
          cols.some((c) => c.includes("valor") || c.includes("recebido") || c.includes("pendente")),
          cols.some((c) => c.includes("status") || c.includes("obs") || c.includes("data")),
        ].filter(Boolean).length;
        if (score >= 2) {
          headerRowIdx = i;
          headerCols = cols;
          break;
        }
      }

      const idx =
        headerRowIdx >= 0
          ? {
              name: findCol(headerCols, ["nome", "paciente", "cliente"]),
              phone: findCol(headerCols, ["tel", "whats", "cel", "fone"]),
              email: findCol(headerCols, ["email", "e-mail"]),
              cpf: findCol(headerCols, ["cpf"]),
              status: findCol(headerCols, ["status", "situacao", "situação"]),
              freq: findCol(headerCols, ["tipo", "frequen", "modalidade"]),
              fee: findCol(headerCols, ["valor", "preco", "preço", "honor"]),
              received: findCol(headerCols, ["recebido", "pago"]),
              pending: findCol(headerCols, ["receber", "pendente", "aberto", "devendo"]),
              payMethod: findCol(headerCols, ["forma", "pgto", "pagamento"]),
              city: findCol(headerCols, ["cidade", "municipio", "município"]),
              month: findCol(headerCols, ["mes", "mês", "compet", "refer"]),
              notes: findCol(headerCols, ["obs", "nota", "anota"]),
            }
          : {
              name: 0,
              phone: 1,
              email: 2,
              cpf: 3,
              status: -1,
              freq: -1,
              fee: 4,
              received: -1,
              pending: -1,
              payMethod: -1,
              city: 5,
              month: 6,
              notes: 7,
            };

      const startRow = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;

      for (let i = startRow; i < lines.length; i++) {
        const cols = splitRow(lines[i]);
        const rawName = idx.name >= 0 ? (cols[idx.name] || "").trim() : "";
        if (!rawName) continue;
        if (
          rawName.toLowerCase().startsWith("total") ||
          cols.some((c) => c.toLowerCase().includes("total (aprox)"))
        ) {
          continue;
        }

        const key = rawName.toLowerCase();
        let patient = knownByName.get(key);
        const feeParsed =
          idx.fee >= 0 && cols[idx.fee] ? parseMoney(cols[idx.fee]) : 0;
        const feeVal = feeParsed > 0 ? feeParsed : data.settings.defaultFee;

        const extraNotes: string[] = [];
        if (idx.freq >= 0 && cols[idx.freq]) extraNotes.push(`Tipo: ${cols[idx.freq]}`);
        if (idx.payMethod >= 0 && cols[idx.payMethod])
          extraNotes.push(`Pgto: ${cols[idx.payMethod]}`);
        if (idx.notes >= 0 && cols[idx.notes]) extraNotes.push(cols[idx.notes]);

        if (!patient) {
          patient = {
            id: generateId("p"),
            name: rawName,
            phone: idx.phone >= 0 ? cols[idx.phone] || "" : "",
            email: idx.email >= 0 ? cols[idx.email] || "" : "",
            cpf: idx.cpf >= 0 ? cols[idx.cpf] || "" : "",
            fee: feeVal,
            city: idx.city >= 0 && cols[idx.city] ? cols[idx.city] : undefined,
            paymentType: "particular",
            status:
              idx.status >= 0 ? parsePatientStatus(cols[idx.status] || "") : "ativo",
            startDate: today,
            notes: extraNotes.join(" · "),
          };
          knownByName.set(key, patient);
          newPatients.push(patient);
        }

        const rawMonth = idx.month >= 0 ? (cols[idx.month] || "").trim() : "";
        const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : currentMonth;

        if (idx.received >= 0 || idx.pending >= 0) {
          const recVal =
            idx.received >= 0 ? parseMoney(cols[idx.received] || "") : 0;
          const pendVal =
            idx.pending >= 0 ? parseMoney(cols[idx.pending] || "") : 0;
          if (recVal > 0) {
            newPayments.push({
              id: generateId("pay"),
              patientId: patient.id,
              month,
              amount: recVal,
              status: "pago",
              paidAt: today,
              receiptStatus: "pendente",
              description: `Importado recebido (${month})`,
            });
          }
          if (pendVal > 0) {
            newPayments.push({
              id: generateId("pay"),
              patientId: patient.id,
              month,
              amount: pendVal,
              status: "pendente",
              receiptStatus: "pendente",
              description: `Importado pendente (${month})`,
            });
          }
        }
      }
    }

    return { newPatients, newPayments };
  }, [rawText, sheets, data.patients, data.settings.defaultFee]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      e.target.value = "";
      return;
    }
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
      try {
        const XLSX = await import("xlsx");
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        const loaded: SheetEntry[] = wb.SheetNames.map((name) => ({
          name,
          text: XLSX.utils.sheet_to_csv(wb.Sheets[name], { FS: "\t" }),
          enabled: true,
        })).filter((s) => s.text.trim().length > 0);
        setSheets(loaded);
        setRawText("");
      } catch {
        // ignora erro de leitura
      }
      e.target.value = "";
      return;
    }
    const text = await file.text();
    setSheets([]);
    setRawText(text);
    e.target.value = "";
  };

  const activePatients = parsed.newPatients.filter(
    (p) => !excludedPatientIds.has(p.id)
  );
  const activePatientIds = new Set(activePatients.map((p) => p.id));
  const existingPatientIds = new Set(data.patients.map((p) => p.id));
  const activePayments = parsed.newPayments.filter(
    (pay) =>
      activePatientIds.has(pay.patientId) ||
      existingPatientIds.has(pay.patientId)
  );
  const totalCount = parsed.newPatients.length + parsed.newPayments.length;
  const activeTotalCount = activePatients.length + activePayments.length;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl scrollbar-thin">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              {step === "upload"
                ? "1/2 · Importar planilha"
                : "2/2 · Revisar e confirmar"}
            </h3>
            <p className="text-xs text-slate-500">
              {step === "upload"
                ? "Envie um arquivo .xlsx / .xls / .csv ou cole direto do Excel/Word."
                : "Confira os registros identificados e desmarque o que não quiser importar."}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === "upload" ? (
          <>
            <div className="mb-3 rounded-2xl border border-sky-100 bg-sky-50/70 p-3 text-xs text-sky-900">
              <strong>Reconhecimento inteligente:</strong> detecta o cabeçalho
              real mesmo com título no topo, lê múltiplas abas, entende status
              variados e separa <em>Já Recebido</em> e <em>A Receber</em>.
            </div>

            <div className="mb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Selecionar arquivo (.xlsx / .csv / .txt)
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/plain"
                onChange={handleFile}
                className="hidden"
              />
            </div>

            {sheets.length > 0 && (
              <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="mb-2 text-xs font-semibold text-slate-700">
                  Abas encontradas ({sheets.filter((s) => s.enabled).length}/
                  {sheets.length} selecionadas):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sheets.map((s, i) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() =>
                        setSheets((prev) =>
                          prev.map((item, idx) =>
                            idx === i ? { ...item, enabled: !item.enabled } : item
                          )
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        s.enabled
                          ? "bg-petroleo-600 text-white"
                          : "border border-slate-200 bg-white text-slate-500"
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => {
                setSheets([]);
                setRawText(e.target.value);
              }}
              placeholder="Ou cole aqui as linhas da sua planilha..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs focus:border-brand-500 focus:bg-white focus:outline-none"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={totalCount === 0}
                onClick={() => {
                  setExcludedPatientIds(new Set());
                  setStep("review");
                }}
                className="rounded-xl bg-petroleo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-petroleo-700 disabled:opacity-50"
              >
                Revisar informações ({totalCount}) →
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-900">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                Selecionados para importar:{" "}
                <strong>{activePatients.length}</strong> paciente(s) e{" "}
                <strong>{activePayments.length}</strong> lançamento(s)
                financeiro(s).
              </p>
            </div>

            {parsed.newPatients.length > 0 && (
              <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-2xl border border-slate-200 p-2">
                {parsed.newPatients.map((p) => {
                  const checked = !excludedPatientIds.has(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                        checked
                          ? "bg-slate-50 text-slate-800"
                          : "bg-white text-slate-400 line-through"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setExcludedPatientIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(p.id)) next.delete(p.id);
                              else next.add(p.id);
                              return next;
                            })
                          }
                          className="h-4 w-4 rounded border-slate-300 text-petroleo-600"
                        />
                        <span className="truncate font-semibold">{p.name}</span>
                        <span className="text-[11px] opacity-75">
                          ({p.status})
                        </span>
                      </span>
                      <span className="shrink-0 font-medium">R$ {p.fee}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep("upload")}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                ← Voltar
              </button>
              <button
                type="button"
                disabled={activeTotalCount === 0}
                onClick={() => {
                  onImportBoth(activePatients, activePayments);
                  onClose();
                }}
                className="rounded-xl bg-petroleo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-petroleo-700 disabled:opacity-50"
              >
                Confirmar importação ({activeTotalCount})
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
