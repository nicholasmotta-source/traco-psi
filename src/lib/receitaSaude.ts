import { Patient, PaymentRecord, Settings } from "./types";
import { isValidCpf } from "./utils";

function onlyDigits(raw?: string): string {
  return (raw || "").replace(/\D/g, "");
}

function formatDateBR(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatAmountCSV(amount: number): string {
  // Sem separador de milhar, vírgula decimal: ex. 1250,00
  return amount.toFixed(2).replace(".", ",");
}

export interface ReceitaSaudeResult {
  csv: string;
  errors: string[];
  rowCount: number;
}

/**
 * Gera o CSV oficial do Manual Receita Saúde v2.1 (perguntas 24 e 25).
 * 16 colunas separadas por `;`, código ocupação 255 (Psicólogo), até 1000 linhas, mesmo ano.
 */
export function buildReceitaSaudeCsv(
  payments: PaymentRecord[],
  patients: Patient[],
  settings: Settings
): ReceitaSaudeResult {
  const errors: string[] = [];
  const profCpf = onlyDigits(settings.cpf);
  if (!isValidCpf(profCpf)) {
    errors.push(
      "Preencha um CPF válido (com dígitos verificadores corretos) em Ajustes antes de exportar para o Receita Saúde."
    );
  }

  if (payments.length === 0) {
    errors.push("Selecione pelo menos um pagamento para exportar.");
    return { csv: "", errors, rowCount: 0 };
  }

  if (payments.length > 1000) {
    errors.push("O Receita Saúde aceita no máximo 1.000 linhas por arquivo.");
  }

  const patientMap = new Map(patients.map((p) => [p.id, p]));
  const years = new Set<string>();
  const lines: string[] = [];
  const crpClean = (settings.crp || "").trim().slice(0, 15);

  for (const pay of payments) {
    const patient = patientMap.get(pay.patientId);
    const pName = patient?.name || "Paciente";
    const paidDate = pay.paidAt || `${pay.month}-01`;
    const year = paidDate.slice(0, 4);
    years.add(year);

    const beneficiaryCpf = onlyDigits(patient?.cpf);
    const payerCpf = onlyDigits(patient?.guardianCpf) || beneficiaryCpf;

    if (!isValidCpf(beneficiaryCpf)) {
      errors.push(`CPF do paciente inválido ou ausente: ${pName}.`);
      continue;
    }
    if (!isValidCpf(payerCpf)) {
      errors.push(`CPF do pagador/responsável inválido: ${pName}.`);
      continue;
    }
    if (!Number.isFinite(pay.amount) || pay.amount <= 0) {
      errors.push(`Valor inválido para ${pName} (${pay.month}).`);
      continue;
    }

    const desc = (
      pay.description
        ? `Atendimento psicologico - ${pay.description}`
        : `Atendimento psicologico - ref. ${pay.month}`
    )
      .replaceAll(";", " ")
      .slice(0, 255);

    // 16 colunas exatas do Manual Receita Saúde v2.1 (págs. 23-25)
    const row = [
      formatDateBR(paidDate), // 1. Data do pagamento (DD/MM/AAAA)
      "R01.001.001", // 2. Código do rendimento (fixo)
      "255", // 3. Código da ocupação (255 = Psicólogo)
      formatAmountCSV(pay.amount), // 4. Valor do pagamento (sem milhar, vírgula decimal)
      "", // 5. Valor da dedução (sempre vazio)
      desc, // 6. Descrição (até 255 chars)
      "PF", // 7. Recebido de (fixo)
      payerCpf, // 8. CPF do pagador (11 dígitos)
      beneficiaryCpf, // 9. CPF do beneficiário (11 dígitos)
      "", // 10. Ind. CPF não informado (vazio)
      "", // 11. CNPJ (vazio)
      "", // 12. Indicador de IRRF (vazio)
      "", // 13. Valor IRRF (vazio)
      "S", // 14. Indicador de recibo (fixo)
      profCpf, // 15. CPF do profissional (11 dígitos)
      crpClean, // 16. Registro profissional (até 15 chars)
    ].join(";");

    lines.push(row);
  }

  if (years.size > 1) {
    errors.push(
      "Todos os pagamentos do mesmo arquivo precisam ser do mesmo ano-calendário."
    );
  }

  return {
    csv: lines.join("\n"),
    errors,
    rowCount: lines.length,
  };
}
