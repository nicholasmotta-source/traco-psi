"use client";

import { useMemo, useRef, useState } from "react";
import { Upload, X, CheckCircle2 } from "lucide-react";
import { AppData, Patient, PaymentRecord } from "@/lib/types";
import { generateId, toISODate } from "@/lib/utils";

interface ImportModalProps {
  data: AppData;
  onClose: () => void;
  onImportBoth: (patients: Patient[], payments: PaymentRecord[]) => void;
}

function splitRow(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed) return [];
  if (trimmed.includes("\t")) return trimmed.split("\t").map((c) => c.trim());
  if (trimmed.includes(";"))
    return trimmed.split(";").map((c) => c.trim().replace(/^"|"$/g, ""));
  return trimmed.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
}

function parseMoney(raw: string, fallback: number): number {
  const cleaned = raw
    .replace(/[R$\s]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function findCol(headers: string[], keywords: string[]): number {
  return headers.findIndex((h) => keywords.some((k) => h.includes(k)));
}

export function ImportModal({ data, onClose, onImportBoth }: ImportModalProps) {
  const [rawText, setRawText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => {
    const newPatients: Patient[] = [];
    const newPayments: PaymentRecord[] = [];
    if (!rawText.trim()) return { newPatients, newPayments };

    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return { newPatients, newPayments };

    const firstCols = splitRow(lines[0]).map((c) => c.toLowerCase());
    const looksLikeHeader = firstCols.some(
      (c) =>
        c.includes("nome") ||
        c.includes("paciente") ||
        c.includes("telefone") ||
        c.includes("valor")
    );

    const idx = looksLikeHeader
      ? {
          name: findCol(firstCols, ["nome", "paciente", "cliente"]),
          phone: findCol(firstCols, ["tel", "whats", "cel", "fone"]),
          email: findCol(firstCols, ["email", "e-mail"]),
          cpf: findCol(firstCols, ["cpf"]),
          fee: findCol(firstCols, ["valor", "preco", "preço", "honor"]),
          city: findCol(firstCols, ["cidade", "municipio", "município"]),
          month: findCol(firstCols, ["mes", "mês", "compet", "refer"]),
          status: findCol(firstCols, ["status", "pago", "situacao", "situação"]),
          notes: findCol(firstCols, ["obs", "nota", "anota"]),
        }
      : {
          name: 0,
          phone: 1,
          email: 2,
          cpf: 3,
          fee: 4,
          city: 5,
          month: 6,
          status: 7,
          notes: 8,
        };

    const startRow = looksLikeHeader ? 1 : 0;
    const today = toISODate(new Date());
    const currentMonth = today.slice(0, 7);

    const knownByName = new Map<string, Patient>();
    for (const p of data.patients) {
      knownByName.set(p.name.trim().toLowerCase(), p);
    }

    for (let i = startRow; i < lines.length; i++) {
      const cols = splitRow(lines[i]);
      const name = idx.name >= 0 ? (cols[idx.name] || "").trim() : "";
      if (!name) continue;

      const key = name.toLowerCase();
      let patient = knownByName.get(key);
      const feeVal =
        idx.fee >= 0 && cols[idx.fee]
          ? parseMoney(cols[idx.fee], data.settings.defaultFee)
          : data.settings.defaultFee;

      if (!patient) {
        patient = {
          id: generateId("p"),
          name,
          phone: idx.phone >= 0 ? cols[idx.phone] || "" : "",
          email: idx.email >= 0 ? cols[idx.email] || "" : "",
          cpf: idx.cpf >= 0 ? cols[idx.cpf] || "" : "",
          fee: feeVal,
          city: idx.city >= 0 && cols[idx.city] ? cols[idx.city] : undefined,
          paymentType: "particular",
          status: "ativo",
          startDate: today,
          notes: idx.notes >= 0 ? cols[idx.notes] || "" : "",
        };
        knownByName.set(key, patient);
        newPatients.push(patient);
      }

      // Se a linha tiver mês ou status financeiro, cria também o lançamento
      const rawMonth = idx.month >= 0 ? (cols[idx.month] || "").trim() : "";
      const rawStatus =
        idx.status >= 0 ? (cols[idx.status] || "").trim().toLowerCase() : "";
      if (rawMonth || rawStatus) {
        const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : currentMonth;
        const isPaid =
          rawStatus.includes("pago") ||
          rawStatus.includes("sim") ||
          rawStatus.includes("ok") ||
          rawStatus.includes("recebido");
        newPayments.push({
          id: generateId("pay"),
          patientId: patient.id,
          month,
          amount: feeVal,
          status: isPaid ? "pago" : "pendente",
          paidAt: isPaid ? today : undefined,
          receiptStatus: "pendente",
          description: `Importado (${month})`,
        });
      }
    }

    return { newPatients, newPayments };
  }, [rawText, data.patients, data.settings.defaultFee]);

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
        const firstSheet = wb.SheetNames[0];
        if (firstSheet) {
          const ws = wb.Sheets[firstSheet];
          const tsv = XLSX.utils.sheet_to_csv(ws, { FS: "\t" });
          setRawText(tsv);
        }
      } catch {
        // ignora erro de leitura
      }
      e.target.value = "";
      return;
    }
    const text = await file.text();
    setRawText(text);
    e.target.value = "";
  };

  const totalCount = parsed.newPatients.length + parsed.newPayments.length;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl scrollbar-thin">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Importar planilha (Pacientes + Financeiro)
            </h3>
            <p className="text-xs text-slate-500">
              Envie um arquivo <strong>.xlsx / .xls / .csv</strong> ou cole direto
              do Excel/Word. O sistema identifica automaticamente as colunas pelo
              cabeçalho e importa pacientes e pagamentos juntos.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-3 rounded-2xl border border-sky-100 bg-sky-50/70 p-3 text-xs text-sky-900">
          <strong>Colunas reconhecidas automaticamente:</strong> Nome,
          Telefone/WhatsApp, E-mail, CPF, Valor, Cidade, Mês (
          <code>AAAA-MM</code>), Status (<code>pago</code>/<code>pendente</code>) e
          Observações — em qualquer ordem.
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

        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={
            "Nome; Telefone; E-mail; Valor; Cidade; Mês; Status\nMaria Silva; (11) 99999-0000; maria@email.com; 200; São Paulo; 2026-12; pago"
          }
          className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs focus:border-brand-500 focus:bg-white focus:outline-none"
        />

        {totalCount > 0 && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-900">
            <p className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Pronto para importar:{" "}
              <strong>{parsed.newPatients.length}</strong> paciente(s) novo(s) e{" "}
              <strong>{parsed.newPayments.length}</strong> lançamento(s)
              financeiro(s).
            </p>
            {parsed.newPatients.length > 0 && (
              <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto text-slate-700">
                {parsed.newPatients.slice(0, 12).map((p) => (
                  <li key={p.id}>
                    • <strong>{p.name}</strong> {p.city ? `· ${p.city}` : ""} ·
                    R$ {p.fee}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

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
              onImportBoth(parsed.newPatients, parsed.newPayments);
              onClose();
            }}
            className="rounded-xl bg-petroleo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-petroleo-700 disabled:opacity-50"
          >
            Importar tudo ({totalCount})
          </button>
        </div>
      </div>
    </div>
  );
}
