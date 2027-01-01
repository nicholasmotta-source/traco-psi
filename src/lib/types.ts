export type Modality = "presencial" | "online";
export type PatientStatus = "ativo" | "espera" | "pausa" | "alta";
export type PaymentType = "particular" | "convenio";
export type Frequency = "semanal" | "quinzenal";
export type SessionStatus =
  | "agendada"
  | "confirmada"
  | "realizada"
  | "falta_avisada"
  | "falta_cobrada"
  | "cancelada";

export interface Settings {
  practitionerName: string;
  crp: string;
  cpf?: string;
  city: string;
  clinicName: string;
  clientTerm: "Paciente" | "Cliente" | "Analisando";
  pixKey: string;
  defaultFee: number;
  sessionDuration: number;
  chargeNoShow: boolean;
  startHour: number;
  endHour: number;
  workDays: number[]; // 1 = Seg ... 6 = Sab
  onlineLink: string;
  lastBackupAt?: string;
  msgReminderTemplate?: string;
  msgFreeSlotsTemplate?: string;
  msgBillingTemplate?: string;
  googleClientId?: string;
  googleDriveAutoBackup?: boolean;
  googleDriveFileId?: string;
  lastDriveBackupAt?: string;
}

export interface Patient {
  id: string;
  name: string;
  phone: string;
  email: string;
  cpf: string;
  birthDate?: string;
  gender?: string;
  address?: string;
  city?: string;
  emergencyContact?: string;
  profession?: string;
  howFound?: string;
  guardianName?: string;
  guardianCpf?: string;
  fee: number;
  paymentType: PaymentType;
  billingMode?: "mensal" | "sessao"; // Fechamento mensal ou avulso por sessão
  status: PatientStatus;
  startDate: string;
  notes: string; // Anotações gerais (sem fluxo pesado de prontuário)
}

export interface RecurringSlot {
  id: string;
  patientId: string;
  dayOfWeek: number; // 1 = Seg, 2 = Ter, 3 = Qua, 4 = Qui, 5 = Sex
  time: string; // "HH:MM"
  modality: Modality;
  frequency: Frequency;
  startDate?: string; // "YYYY-MM-DD" — âncora para recorrência quinzenal
  endDate?: string; // "YYYY-MM-DD" — opcional ("até o fim de...")
}

export interface Session {
  id: string;
  patientId: string;
  date: string; // "YYYY-MM-DD"
  time: string; // "HH:MM"
  modality: Modality;
  status: SessionStatus;
  priceSnapshot: number;
  paid?: boolean; // Pagamento avulso por sessão
  quickNote?: string;
  googleEventId?: string;
  // Registro estruturado local (sem IA em nuvem)
  summary?: string;
  agreements?: string[];
  followUps?: string[];
  procedures?: string[];
  privateNote?: string;
  recordedAt?: string;
}

export interface PaymentRecord {
  id: string;
  patientId: string;
  month: string; // "YYYY-MM"
  amount: number;
  status: "pendente" | "pago";
  paidAt?: string;
  billingSentAt?: string; // Data em que a cobrança foi copiada/enviada
  receiptStatus: "pendente" | "emitido";
  receiptIssuedAt?: string;
  receitaSaudeExportedAt?: string;
  description?: string;
}

export interface CustomDocTemplate {
  id: string;
  label: string;
  desc: string;
  body: string;
}

export interface AppData {
  version: number;
  settings: Settings;
  patients: Patient[];
  recurringSlots: RecurringSlot[];
  sessions: Session[];
  payments: PaymentRecord[];
  customDocs?: CustomDocTemplate[];
}
