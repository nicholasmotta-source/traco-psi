import { AppData, Modality, PatientStatus, PaymentType, Frequency, SessionStatus } from "./types";
import { createSeedData } from "./seed";

const STORAGE_KEY = "consultorio_psico_data_v1";

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_ITEMS_PER_LIST = 5000;
const VALID_CLIENT_TERMS = new Set(["Paciente", "Cliente", "Analisando"]);
const VALID_MODALITIES = new Set<Modality>(["presencial", "online"]);
const VALID_PATIENT_STATUS = new Set<PatientStatus>(["ativo", "pausa", "alta"]);
const VALID_PAYMENT_TYPES = new Set<PaymentType>(["particular", "convenio"]);
const VALID_FREQUENCIES = new Set<Frequency>(["semanal", "quinzenal"]);
const VALID_SESSION_STATUS = new Set<SessionStatus>([
  "agendada",
  "confirmada",
  "realizada",
  "falta_avisada",
  "falta_cobrada",
  "cancelada",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown, maxLen = 5000): value is string {
  return typeof value === "string" && value.length <= maxLen;
}

function isOptionalString(value: unknown, maxLen = 5000): value is string | undefined {
  return value === undefined || isString(value, maxLen);
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isSafeHttpUrlOrEmpty(value: unknown): boolean {
  if (typeof value !== "string" || value.trim() === "") return true;
  if (value.length > 500) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function loadAppData(): AppData {
  if (typeof window === "undefined") {
    return createSeedData();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.patients)) {
      return createSeedData();
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

export function saveAppData(data: AppData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignora falha de quota silenciosamente; usuário pode exportar backup
  }
}

export function exportBackupJson(data: AppData): AppData {
  const updated: AppData = {
    ...data,
    settings: {
      ...data.settings,
      lastBackupAt: new Date().toISOString(),
    },
  };
  const blob = new Blob([JSON.stringify(updated, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateStamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `backup-consultorio-${dateStamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
  return updated;
}

export function validateBackupJson(raw: string): AppData {
  if (raw.length === 0) {
    throw new Error("Arquivo de backup vazio.");
  }
  const byteSize = new TextEncoder().encode(raw).length;
  if (byteSize > MAX_BACKUP_BYTES) {
    throw new Error("Arquivo de backup excede o limite de 5 MB.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("O arquivo não contém um JSON válido.");
  }

  if (!isRecord(parsed)) {
    throw new Error("Estrutura de backup inválida.");
  }

  const { version, settings, patients, recurringSlots, sessions, payments } = parsed;

  if (version !== undefined && (typeof version !== "number" || !Number.isInteger(version) || version < 1)) {
    throw new Error("Versão de backup inválida.");
  }

  if (!isRecord(settings)) {
    throw new Error("Seção de ajustes inválida no backup.");
  }

  if (
    !isString(settings.practitionerName, 200) ||
    !isString(settings.crp, 60) ||
    !isString(settings.city, 120) ||
    !isString(settings.clinicName, 200) ||
    !VALID_CLIENT_TERMS.has(String(settings.clientTerm)) ||
    !isString(settings.pixKey, 200) ||
    !isFiniteNonNegative(settings.defaultFee) ||
    typeof settings.sessionDuration !== "number" ||
    !Number.isFinite(settings.sessionDuration) ||
    settings.sessionDuration < 5 ||
    settings.sessionDuration > 240 ||
    typeof settings.chargeNoShow !== "boolean" ||
    typeof settings.startHour !== "number" ||
    !Number.isInteger(settings.startHour) ||
    settings.startHour < 0 ||
    settings.startHour > 23 ||
    typeof settings.endHour !== "number" ||
    !Number.isInteger(settings.endHour) ||
    settings.endHour < 0 ||
    settings.endHour > 23 ||
    !Array.isArray(settings.workDays) ||
    settings.workDays.length > 7 ||
    !settings.workDays.every((d) => typeof d === "number" && Number.isInteger(d) && d >= 0 && d <= 6) ||
    !isSafeHttpUrlOrEmpty(settings.onlineLink) ||
    !isOptionalString(settings.lastBackupAt, 60)
  ) {
    throw new Error("Campos de ajustes inválidos ou fora do esperado no backup.");
  }

  if (
    !Array.isArray(patients) ||
    !Array.isArray(recurringSlots) ||
    !Array.isArray(sessions) ||
    !Array.isArray(payments)
  ) {
    throw new Error("Listas obrigatórias ausentes no arquivo de backup.");
  }

  if (
    patients.length > MAX_ITEMS_PER_LIST ||
    recurringSlots.length > MAX_ITEMS_PER_LIST ||
    sessions.length > MAX_ITEMS_PER_LIST ||
    payments.length > MAX_ITEMS_PER_LIST
  ) {
    throw new Error("O arquivo de backup contém registros além do limite permitido.");
  }

  for (const p of patients) {
    if (
      !isRecord(p) ||
      !isString(p.id, 120) ||
      !isString(p.name, 200) ||
      !isString(p.phone, 60) ||
      !isString(p.email, 200) ||
      !isString(p.cpf, 40) ||
      !isOptionalString(p.birthDate, 30) ||
      !isOptionalString(p.guardianName, 200) ||
      !isOptionalString(p.guardianCpf, 40) ||
      !isFiniteNonNegative(p.fee) ||
      !VALID_PAYMENT_TYPES.has(p.paymentType as PaymentType) ||
      !VALID_PATIENT_STATUS.has(p.status as PatientStatus) ||
      !isString(p.startDate, 30) ||
      !isString(p.notes, 10000)
    ) {
      throw new Error("Um registro de paciente no backup está inválido.");
    }
  }

  for (const slot of recurringSlots) {
    if (
      !isRecord(slot) ||
      !isString(slot.id, 120) ||
      !isString(slot.patientId, 120) ||
      typeof slot.dayOfWeek !== "number" ||
      !Number.isInteger(slot.dayOfWeek) ||
      slot.dayOfWeek < 0 ||
      slot.dayOfWeek > 6 ||
      !isString(slot.time, 10) ||
      !VALID_MODALITIES.has(slot.modality as Modality) ||
      !VALID_FREQUENCIES.has(slot.frequency as Frequency)
    ) {
      throw new Error("Um horário fixo no backup está inválido.");
    }
  }

  for (const s of sessions) {
    if (
      !isRecord(s) ||
      !isString(s.id, 120) ||
      !isString(s.patientId, 120) ||
      !isString(s.date, 30) ||
      !isString(s.time, 10) ||
      !VALID_MODALITIES.has(s.modality as Modality) ||
      !VALID_SESSION_STATUS.has(s.status as SessionStatus) ||
      !isFiniteNonNegative(s.priceSnapshot) ||
      !isOptionalString(s.quickNote, 2000) ||
      !isOptionalString(s.summary, 10000) ||
      !isOptionalString(s.privateNote, 10000) ||
      !isOptionalString(s.recordedAt, 60) ||
      (s.agreements !== undefined &&
        (!Array.isArray(s.agreements) || !s.agreements.every((i) => isString(i, 1000)))) ||
      (s.followUps !== undefined &&
        (!Array.isArray(s.followUps) || !s.followUps.every((i) => isString(i, 1000)))) ||
      (s.procedures !== undefined &&
        (!Array.isArray(s.procedures) || !s.procedures.every((i) => isString(i, 1000))))
    ) {
      throw new Error("Uma sessão no backup está inválida.");
    }
  }

  for (const pay of payments) {
    if (
      !isRecord(pay) ||
      !isString(pay.id, 120) ||
      !isString(pay.patientId, 120) ||
      !isString(pay.month, 20) ||
      !isFiniteNonNegative(pay.amount) ||
      (pay.status !== "pendente" && pay.status !== "pago") ||
      !isOptionalString(pay.paidAt, 30) ||
      (pay.receiptStatus !== "pendente" && pay.receiptStatus !== "emitido") ||
      !isOptionalString(pay.receiptIssuedAt, 30) ||
      !isOptionalString(pay.description, 300)
    ) {
      throw new Error("Um registro de pagamento no backup está inválido.");
    }
  }

  return parsed as unknown as AppData;
}
