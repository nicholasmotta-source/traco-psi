"use client";

import { useMemo, useRef, useState } from "react";
import { Upload, X, CheckCircle2 } from "lucide-react";
import { AppData, Patient, PaymentRecord } from "@/lib/types";
import { generateId, toISODate } from "@/lib/utils";

interface ImportModalProps {
  data: AppData;
  onClose: () => void;
  onImportPatients: (patients: Patient[]) => void;
  onImportPayments: (payments: PaymentRecord[]) => void;
}

function splitRow(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed) return [];
  if (trimmed.includes("\t")) return trimmed.split("\t").map((c) => c.trim());
  if (trimmed.includes(";")) return trimmed.split(";").map((c) => c.trim().replace(/^"|"$/g, ""));
  return trimmed.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
}

function parseMoney(raw: string, fallback: number): number {
  const cleaned = raw.replace(/[R$\s]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function ImportModal({
  data,
  onClose,
  onImportPatients,
  onImportPayments,
}: ImportModalProps) {
  const [kind, setKind] = useState<"pacientes" | "financeiro">("pacientes");
  const [rawText, setRawText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const previewPatients = useMemo(() => {
    if (kind !== "pacientes" || !rawText.trim()) return [];
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const results: Patient[] = [];
    const today = toISODate(new Date());

    for (let i = 0; i < lines.length; i++) {
      const cols = splitRow(lines[i]);
      if (cols.length === 0) continue;
      // pula cabeçalho óbvio
      if (i === 0 && cols[0].toLowerCase().includes("nome")) continue;
      const name = cols[0];
      if (!name) continue;
      results.push({
        id: generateId("p"),
        name,
        phone: cols[1] || "",
        email: cols[2] || "",
        cpf: cols[3] || "",
        fee: cols[4] ? parseMoney(cols[4], data.settings.defaultFee) : data.settings.defaultFee,
        city: cols[5] || undefined,
        paymentType: "particular",
        status: "ativo",
        startDate: today,
        notes: cols[6] || "",
      });
    }
    return results;
  }, [kind, rawText, data.settings.defaultFee]);

  const previewPayments = useMemo(() => {
    if (kind !== "financeiro" || !rawText.trim()) return [];
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const results: PaymentRecord[] = [];
    const currentMonth = toISODate(new Date()).slice(0, 7);

    for (let i = 0; i < lines.length; i++) {
      const cols = splitRow(lines[i]);
      if (cols.length === 0) continue;
      if (
        i === 0 &&
        (cols[0].toLowerCase().includes("paciente") ||
          cols[0].toLowerCase().includes("nome"))
      ) {
        continue;
      }
      const pName = cols[0].toLowerCase();
      const matched = data.patients.find((p) =>
        p.name.toLowerCase().includes(pName)
      );
      if (!matched) continue;
      const month = /^\d{4}-\d{2}$/.test(cols[1] || "") ? cols[1] : currentMonth;
      const amount = cols[2] ? parseMoney(cols[2], matched.fee) : matched.fee;
      const statusRaw = (cols[3] || "").toLowerCase();
      const isPaid = statusRaw.includes("pago") || statusRaw.includes("sim") || statusRaw.includes("ok");
      results.push({
        id: generateId("pay"),
        patientId: matched.id,
        month,
        amount,
        status: isPaid ? "pago" : "pendente",
        paidAt: isPaid ? toISODate(new Date()) : undefined,
        receiptStatus: "pendente",
        description: `Importado (${month})`,
      });
    }
    return results;
  }, [kind, rawText, data.patients]);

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

  const handleConfirm = () => {
    if (kind === "pacientes" && previewPatients.length > 0) {
      onImportPatients(previewPatients);
      onClose();
    } else if (kind === "financeiro" && previewPayments.length > 0) {
      onImportPayments(previewPayments);
      onClose();
    }
  };

  const count =
    kind === "pacientes" ? previewPatients.length : previewPayments.length;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl scrollbar-thin">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Importar de Excel / Word / CSV
            </h3>
            <p className="text-xs text-slate-500">
              Cole as linhas copiadas da planilha ou documento, ou selecione um arquivo .csv/.txt.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            onClick={() => setKind("pacientes")}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              kind === "pacientes"
                ? "bg-petroleo-600 text-white"
                : "text-slate-600 hover:bg-white"
            }`}
          >
            Pacientes
          </button>
          <button
            onClick={() => setKind("financeiro")}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              kind === "financeiro"
                ? "bg-petroleo-600 text-white"
                : "text-slate-600 hover:bg-white"
            }`}
          >
            Financeiro
          </button>
        </div>

        <div className="mb-3 rounded-2xl border border-sky-100 bg-sky-50/70 p-3 text-xs text-sky-900">
          {kind === "pacientes" ? (
            <span>
              <strong>Ordem esperada das colunas:</strong> Nome, Telefone, E-mail,
              CPF, Valor, Cidade, Observações (pode deixar as últimas em branco).
            </span>
          ) : (
            <span>
              <strong>Ordem esperada das colunas:</strong> Nome do paciente (já
              cadastrado), Mês (<code>AAAA-MM</code>), Valor, Status (
              <code>pago</code> ou <code>pendente</code>).
            </span>
          )}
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
            kind === "pacientes"
              ? "Maria Silva; (11) 99999-0000; maria@email.com; 123.456.789-00; 200; São Paulo"
              : "Maria Silva; 2026-12; 800; pago"
          }
          className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs focus:border-brand-500 focus:bg-white focus:outline-none"
        />

        {count > 0 && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {count} registro(s) pronto(s) para importar (nada existente será apagado):
            </p>
            <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto text-xs text-slate-700">
              {kind === "pacientes"
                ? previewPatients.slice(0, 15).map((p) => (
                    <li key={p.id}>
                      • <strong>{p.name}</strong> {p.phone ? `· ${p.phone}` : ""} · R${" "}
                      {p.fee}
                    </li>
                  ))
                : previewPayments.slice(0, 15).map((pay) => {
                    const pName =
                      data.patients.find((p) => p.id === pay.patientId)?.name ||
                      "Paciente";
                    return (
                      <li key={pay.id}>
                        • <strong>{pName}</strong> · {pay.month} · R$ {pay.amount} ({pay.status})
                      </li>
                    );
                  })}
            </ul>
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
            disabled={count === 0}
            onClick={handleConfirm}
            className="rounded-xl bg-petroleo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-petroleo-700 disabled:opacity-50"
          >
            Importar {count > 0 ? `(${count})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
