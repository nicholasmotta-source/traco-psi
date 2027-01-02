"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Download,
  NotebookPen,
  Pencil,
  Phone,
  Mail,
  Plus,
  Printer,
  Search,
  Upload,
  UserCheck,
  Save,
  Trash2,
} from "lucide-react";
import { ImportModal } from "./ImportModal";
import {
  exportPatientRecordJson,
  printPatientRecordPdf,
} from "@/lib/patientExport";
import {
  AppData,
  Frequency,
  Modality,
  Patient,
  PatientStatus,
  PaymentType,
  RecurringSlot,
  Session,
} from "@/lib/types";
import {
  DAY_NAMES,
  formatCurrency,
  formatName,
  formatShortDate,
  generateId,
  getAvatarColor,
  getInitials,
  isValidCpf,
  maskCpf,
  toISODate,
} from "@/lib/utils";

interface PatientsViewProps {
  data: AppData;
  discreet: boolean;
  selectedPatientId: string | null;
  onSelectPatient: (id: string | null) => void;
  onSavePatient: (patient: Patient, initialSlot?: RecurringSlot) => void;
  onDeletePatient: (id: string) => void;
  onOpenRecordSession: (session: Session) => void;
  onDeleteSession?: (sessionId: string) => void;
  onSaveSlot?: (slot: RecurringSlot) => void;
  onReplaceData?: (newData: AppData, message: string) => void;
}

export function PatientsView({
  data,
  discreet,
  selectedPatientId,
  onSelectPatient,
  onSavePatient,
  onDeletePatient,
  onOpenRecordSession,
  onDeleteSession,
  onSaveSlot,
  onReplaceData,
}: PatientsViewProps) {
  const [filter, setFilter] = useState<PatientStatus | "todos">("ativo");
  const [search, setSearch] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formCpf, setFormCpf] = useState("");
  const [formBirthDate, setFormBirthDate] = useState("");
  const [formGender, setFormGender] = useState("");
  const [formCity, setFormCity] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formEmergencyContact, setFormEmergencyContact] = useState("");
  const [formProfession, setFormProfession] = useState("");
  const [formHowFound, setFormHowFound] = useState("");
  const [formGuardian, setFormGuardian] = useState("");
  const [formGuardianCpf, setFormGuardianCpf] = useState("");
  const [formSlotEnabled, setFormSlotEnabled] = useState(false);
  const [formSlotDay, setFormSlotDay] = useState(3);
  const [formSlotTime, setFormSlotTime] = useState("15:00");
  const [formSlotModality, setFormSlotModality] = useState<Modality>("online");
  const [formSlotFreq, setFormSlotFreq] = useState<Frequency>("semanal");
  const [formSlotStartDate, setFormSlotStartDate] = useState(() =>
    toISODate(new Date())
  );
  const [formSlotEndDate, setFormSlotEndDate] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [formFee, setFormFee] = useState(String(data.settings.defaultFee));
  const [formPaymentType, setFormPaymentType] =
    useState<PaymentType>("particular");
  const [formBillingMode, setFormBillingMode] = useState<"mensal" | "sessao">(
    "mensal"
  );
  const [formNotes, setFormNotes] = useState("");

  const filtered = data.patients.filter((p) => {
    const matchesStatus = filter === "todos" || p.status === filter;
    const matchesQuery =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.phone.includes(search);
    return matchesStatus && matchesQuery;
  });

  const selected =
    data.patients.find((p) => p.id === selectedPatientId) ||
    filtered[0] ||
    null;

  const [noteDraft, setNoteDraft] = useState<string>("");
  const [editingNoteFor, setEditingNoteFor] = useState<string | null>(null);
  const [includePrivateNotes, setIncludePrivateNotes] = useState(false);

  const activeNotesValue =
    selected && editingNoteFor === selected.id
      ? noteDraft
      : selected?.notes || "";

  const openNewModal = () => {
    setEditingPatientId(null);
    setFormName("");
    setFormPhone("");
    setFormEmail("");
    setFormCpf("");
    setFormBirthDate("");
    setFormGender("");
    setFormCity("");
    setFormAddress("");
    setFormEmergencyContact("");
    setFormProfession("");
    setFormHowFound("");
    setFormGuardian("");
    setFormGuardianCpf("");
    setFormSlotEnabled(false);
    setFormSlotDay(3);
    setFormSlotTime("15:00");
    setFormSlotModality("online");
    setFormSlotFreq("semanal");
    setFormSlotStartDate(toISODate(new Date()));
    setFormSlotEndDate("");
    setFormError(null);
    setFormFee(String(data.settings.defaultFee));
    setFormPaymentType("particular");
    setFormBillingMode("mensal");
    setFormNotes("");
    setShowNewModal(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditingPatientId(patient.id);
    setFormName(patient.name);
    setFormPhone(patient.phone);
    setFormEmail(patient.email);
    setFormCpf(patient.cpf);
    setFormBirthDate(patient.birthDate || "");
    setFormGender(patient.gender || "");
    setFormCity(patient.city || "");
    setFormAddress(patient.address || "");
    setFormEmergencyContact(patient.emergencyContact || "");
    setFormProfession(patient.profession || "");
    setFormHowFound(patient.howFound || "");
    setFormGuardian(patient.guardianName || "");
    setFormGuardianCpf(patient.guardianCpf || "");
    setFormFee(String(patient.fee));
    setFormPaymentType(patient.paymentType);
    setFormBillingMode(patient.billingMode || "mensal");
    setFormNotes(patient.notes || "");
    setFormError(null);
    setShowNewModal(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError("Informe o nome completo.");
      return;
    }
    if (formCpf.trim() && !isValidCpf(formCpf)) {
      setFormError("CPF do paciente inválido. Confira os dígitos ou deixe em branco.");
      return;
    }
    if (formGuardianCpf.trim() && !isValidCpf(formGuardianCpf)) {
      setFormError("CPF do responsável inválido. Confira os dígitos ou deixe em branco.");
      return;
    }
    const parsedFee = Number(formFee);
    if (formFee.trim() !== "" && (!Number.isFinite(parsedFee) || parsedFee < 0)) {
      setFormError("O valor da sessão não pode ser negativo.");
      return;
    }
    const resolvedFee =
      formFee.trim() === "" ? data.settings.defaultFee : parsedFee;
    setFormError(null);
    if (editingPatientId) {
      const existing = data.patients.find((p) => p.id === editingPatientId);
      if (!existing) return;
      onSavePatient({
        ...existing,
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim(),
        cpf: formCpf.trim(),
        birthDate: formBirthDate || undefined,
        gender: formGender.trim() || undefined,
        city: formCity.trim() || undefined,
        address: formAddress.trim() || undefined,
        emergencyContact: formEmergencyContact.trim() || undefined,
        profession: formProfession.trim() || undefined,
        howFound: formHowFound.trim() || undefined,
        guardianName: formGuardian.trim() || undefined,
        guardianCpf: formGuardianCpf.trim() || undefined,
        fee: resolvedFee,
        paymentType: formPaymentType,
        billingMode: formBillingMode,
        notes: formNotes.trim(),
      });
      setShowNewModal(false);
      setEditingPatientId(null);
      return;
    }
    if (formSlotEnabled && formSlotStartDate && formSlotEndDate && formSlotEndDate < formSlotStartDate) {
      setFormError("No horário fixo, a data 'Até' não pode ser anterior a 'A partir de'.");
      return;
    }
    if (formSlotEnabled) {
      const conflicts = data.recurringSlots.filter(
        (s) => s.dayOfWeek === formSlotDay && s.time === formSlotTime
      );
      if (conflicts.length > 0) {
        const names = conflicts
          .map((c) => {
            const p = data.patients.find((item) => item.id === c.patientId);
            return `${p?.name || "Paciente"} (${c.frequency})`;
          })
          .join(", ");
        const allowOverlap = window.confirm(
          `Atenção: já existe atendimento fixo em ${DAY_NAMES[formSlotDay]} às ${formSlotTime} com: ${names}.\n\nDeseja cadastrar mesmo assim (ex.: horários quinzenais alternados)?`
        );
        if (!allowOverlap) return;
      }
    }
    const created: Patient = {
      id: generateId("p"),
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim(),
      cpf: formCpf.trim(),
      birthDate: formBirthDate || undefined,
      gender: formGender.trim() || undefined,
      city: formCity.trim() || undefined,
      address: formAddress.trim() || undefined,
      emergencyContact: formEmergencyContact.trim() || undefined,
      profession: formProfession.trim() || undefined,
      howFound: formHowFound.trim() || undefined,
      guardianName: formGuardian.trim() || undefined,
      guardianCpf: formGuardianCpf.trim() || undefined,
      fee: resolvedFee,
      paymentType: formPaymentType,
      billingMode: formBillingMode,
      status: "ativo",
      startDate: toISODate(new Date()),
      notes: formNotes.trim(),
    };
    const initialSlot: RecurringSlot | undefined = formSlotEnabled
      ? {
          id: generateId("slot"),
          patientId: created.id,
          dayOfWeek: formSlotDay,
          time: formSlotTime,
          modality: formSlotModality,
          frequency: formSlotFreq,
          startDate: formSlotStartDate || toISODate(new Date()),
          endDate: formSlotEndDate || undefined,
        }
      : undefined;
    onSavePatient(created, initialSlot);
    onSelectPatient(created.id);
    setShowNewModal(false);
    setFormName("");
    setFormPhone("");
    setFormEmail("");
    setFormCpf("");
    setFormBirthDate("");
    setFormGender("");
    setFormCity("");
    setFormAddress("");
    setFormEmergencyContact("");
    setFormProfession("");
    setFormHowFound("");
    setFormGuardian("");
    setFormGuardianCpf("");
    setFormSlotEnabled(false);
    setFormSlotDay(3);
    setFormSlotTime("15:00");
    setFormSlotModality("online");
    setFormSlotFreq("semanal");
    setFormSlotStartDate(toISODate(new Date()));
    setFormSlotEndDate("");
    setFormNotes("");
  };

  const sessionsOfSelected = selected
    ? data.sessions
        .filter((s) => s.patientId === selected.id)
        .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            {data.settings.clientTerm}s
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {data.patients.filter((p) => p.status === "ativo").length} ativos ·{" "}
            {data.patients.length} cadastrados no total
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {onReplaceData && (
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              title="Importar pacientes ou lançamentos de Excel, Word ou CSV"
            >
              <Upload className="h-4 w-4 text-slate-500" />
              Importar
            </button>
          )}
          <button
            onClick={openNewModal}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-petroleo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-petroleo-700"
          >
            <Plus className="h-4 w-4" />
            Novo {data.settings.clientTerm.toLowerCase()}
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
          {(["ativo", "espera", "pausa", "alta", "todos"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                filter === status
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {status === "todos"
                ? "Todos"
                : status === "ativo"
                  ? "Ativos"
                  : status === "espera"
                    ? "Espera"
                    : status === "pausa"
                      ? "Em pausa"
                      : "Alta"}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome ou telefone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Lista */}
        <div
          className={`space-y-2 ${mobileShowDetail ? "hidden lg:block" : "block"}`}
        >
          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Nenhum registro encontrado nesse filtro.
            </div>
          ) : (
            filtered.map((patient) => {
              const isSelected = selected?.id === patient.id;
              return (
                <button
                  key={patient.id}
                  onClick={() => {
                    onSelectPatient(patient.id);
                    setEditingNoteFor(null);
                    setMobileShowDetail(true);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? "border-violet-400 bg-violet-50/70 shadow-sm"
                      : "border-slate-200/80 bg-white hover:border-violet-200"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-bold ${getAvatarColor(patient.id)}`}
                  >
                    {getInitials(patient.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {formatName(patient.name, discreet)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {patient.paymentType === "convenio"
                        ? "Convênio"
                        : formatCurrency(patient.fee, discreet)}{" "}
                      ·{" "}
                      {patient.status === "ativo"
                        ? "Ativo"
                        : patient.status === "espera"
                          ? "Lista de espera"
                          : patient.status === "pausa"
                            ? "Em pausa"
                            : "Alta"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Ficha */}
        <div
          className={`lg:col-span-2 ${!mobileShowDetail ? "hidden lg:block" : "block"}`}
        >
          {!selected ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Selecione um {data.settings.clientTerm.toLowerCase()} ao lado para
              ver os dados e anotações gerais.
            </div>
          ) : (
            <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar para lista
              </button>
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-slate-900">
                    {formatName(selected.name, discreet)}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {discreet ? "(••) •••••-••••" : selected.phone || "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {discreet ? "••••@••••" : selected.email || "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                      CPF: {discreet ? "•••.•••.•••-••" : maskCpf(selected.cpf)}
                    </span>
                  </div>
                  {selected.guardianName && (
                    <p className="mt-1.5 text-xs text-amber-700">
                      Responsável:{" "}
                      {formatName(selected.guardianName, discreet)}
                    </p>
                  )}
                  {!discreet &&
                    (selected.city ||
                      selected.address ||
                      selected.birthDate ||
                      selected.emergencyContact ||
                      selected.profession ||
                      selected.howFound) && (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        {selected.birthDate && (
                          <span>
                            Nasc.: {formatShortDate(selected.birthDate)}
                          </span>
                        )}
                        {selected.city && <span>Cidade: {selected.city}</span>}
                        {selected.address && (
                          <span>Endereço: {selected.address}</span>
                        )}
                        {selected.profession && (
                          <span>Profissão: {selected.profession}</span>
                        )}
                        {selected.emergencyContact && (
                          <span>Emergência: {selected.emergencyContact}</span>
                        )}
                        {selected.howFound && (
                          <span>Origem: {selected.howFound}</span>
                        )}
                      </div>
                    )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selected.status}
                    onChange={(e) =>
                      onSavePatient({
                        ...selected,
                        status: e.target.value as PatientStatus,
                      })
                    }
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="espera">Lista de espera</option>
                    <option value="pausa">Em pausa</option>
                    <option value="alta">Alta</option>
                  </select>

                  <button
                    onClick={() => openEditModal(selected)}
                    title="Editar dados cadastrais"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>

                  <button
                    onClick={() => onDeletePatient(selected.id)}
                    title="Remover cadastro"
                    className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Resumo financeiro do paciente */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-warm-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Valor da sessão
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-slate-900">
                    {selected.paymentType === "convenio"
                      ? "Convênio"
                      : formatCurrency(selected.fee, discreet)}
                  </p>
                </div>
                <div className="rounded-xl bg-warm-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Sessões registradas
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-slate-900">
                    {sessionsOfSelected.length}
                  </p>
                </div>
                <div className="rounded-xl bg-warm-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Início
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-slate-900">
                    {formatShortDate(selected.startDate)}
                  </p>
                </div>
              </div>

              {/* Anotações gerais */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <label className="text-sm font-semibold text-slate-900">
                      Anotações gerais (acompanhamento)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Preferências, combinados, contatos e visão geral do acompanhamento.
                    </p>
                  </div>
                  {editingNoteFor === selected.id && (
                    <button
                      onClick={() => {
                        onSavePatient({ ...selected, notes: noteDraft });
                        setEditingNoteFor(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1 text-xs font-medium text-white hover:bg-brand-700"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Salvar anotação
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  disabled={discreet}
                  value={discreet ? "Oculto no modo discreto." : activeNotesValue}
                  onFocus={() => {
                    if (editingNoteFor !== selected.id) {
                      setNoteDraft(selected.notes);
                      setEditingNoteFor(selected.id);
                    }
                  }}
                  onChange={(e) => {
                    setEditingNoteFor(selected.id);
                    setNoteDraft(e.target.value);
                  }}
                  placeholder="Espaço livre para preferências de horário, combinados, contatos e observações gerais..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-700 focus:border-brand-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Prontuário / Sessões trabalhadas */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Prontuário e sessões trabalhadas ({sessionsOfSelected.length})
                  </h4>
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600"
                      title="Por padrão, notas privadas ficam fora da exportação PDF (CFP)"
                    >
                      <input
                        type="checkbox"
                        checked={includePrivateNotes}
                        onChange={(e) => setIncludePrivateNotes(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                      Incluir notas privadas
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        printPatientRecordPdf(data, selected, includePrivateNotes)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      title="Abrir prontuário formatado para impressão / salvar em PDF"
                    >
                      <Printer className="h-3 w-3" />
                      Exportar PDF
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportPatientRecordJson(
                          data,
                          selected,
                          includePrivateNotes
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      title="Baixar prontuário e histórico apenas deste paciente em JSON"
                    >
                      <Download className="h-3 w-3" />
                      JSON
                    </button>
                  </div>
                </div>
                {sessionsOfSelected.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Nenhuma sessão registrada ainda.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {sessionsOfSelected.map((s) => {
                      const hasRecord = Boolean(
                        s.summary ||
                          (s.followUps && s.followUps.length > 0) ||
                          (s.agreements && s.agreements.length > 0) ||
                          (s.procedures && s.procedures.length > 0) ||
                          s.privateNote
                      );
                      return (
                        <div
                          key={s.id}
                          className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-900">
                                {formatShortDate(s.date)} às {s.time}
                              </span>{" "}
                              <span className="text-slate-500">
                                · {s.modality}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 font-medium ${
                                  s.status === "realizada"
                                    ? "bg-brand-100 text-brand-700"
                                    : s.status === "falta_cobrada"
                                      ? "bg-rose-100 text-rose-700"
                                      : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {s.status.replace("_", " ")}
                              </span>
                              <button
                                onClick={() => onOpenRecordSession(s)}
                                className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100"
                              >
                                <NotebookPen className="h-3 w-3" />
                                {hasRecord ? "Editar registro" : "Registrar"}
                              </button>
                              {onDeleteSession && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        `Excluir a sessão de ${formatShortDate(s.date)} às ${s.time}?`
                                      )
                                    ) {
                                      onDeleteSession(s.id);
                                    }
                                  }}
                                  title="Excluir sessão"
                                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          {!discreet && hasRecord && (
                            <div className="mt-2.5 space-y-1.5 border-t border-slate-200/70 pt-2.5 text-slate-700">
                              {s.summary && (
                                <p>
                                  <strong className="text-slate-900">Resumo:</strong>{" "}
                                  {s.summary}
                                </p>
                              )}
                              {s.followUps && s.followUps.length > 0 && (
                                <p className="text-amber-900">
                                  <strong>Retomar na próxima:</strong>{" "}
                                  {s.followUps.join("; ")}
                                </p>
                              )}
                              {s.agreements && s.agreements.length > 0 && (
                                <p>
                                  <strong className="text-slate-900">Combinados:</strong>{" "}
                                  {s.agreements.join("; ")}
                                </p>
                              )}
                              {s.procedures && s.procedures.length > 0 && (
                                <p>
                                  <strong className="text-slate-900">Técnicas:</strong>{" "}
                                  {s.procedures.join("; ")}
                                </p>
                              )}
                              {s.privateNote && (
                                <p className="italic text-slate-500">
                                  <strong>Nota privada:</strong> {s.privateNote}
                                </p>
                              )}
                            </div>
                          )}

                          {!discreet && !hasRecord && s.quickNote && (
                            <p className="mt-1.5 text-slate-500">
                              {s.quickNote}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Novo Paciente */}
      {showNewModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
            <form
              onSubmit={handleCreate}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            >
            <h3 className="text-lg font-semibold text-slate-900">
              {editingPatientId
                ? `Editar ${data.settings.clientTerm.toLowerCase()}`
                : `Cadastrar ${data.settings.clientTerm.toLowerCase()}`}
            </h3>
            {formError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nome completo *
                </label>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Telefone / WhatsApp
                </label>
                <input
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  CPF (para recibo)
                </label>
                <input
                  value={formCpf}
                  onChange={(e) => setFormCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  E-mail
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Data de nascimento
                </label>
                <input
                  type="date"
                  value={formBirthDate}
                  onChange={(e) => setFormBirthDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Gênero
                </label>
                <select
                  value={formGender}
                  onChange={(e) => setFormGender(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Não informado</option>
                  <option value="Feminino">Feminino</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Não-binário">Não-binário</option>
                  <option value="Outro">Outro</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Cidade / UF
                </label>
                <input
                  value={formCity}
                  onChange={(e) => setFormCity(e.target.value)}
                  placeholder="Ex.: Porto Alegre / RS"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Endereço
                </label>
                <input
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Rua, número, bairro"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Contato de emergência
                </label>
                <input
                  value={formEmergencyContact}
                  onChange={(e) => setFormEmergencyContact(e.target.value)}
                  placeholder="Nome e telefone"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Profissão / ocupação
                </label>
                <input
                  value={formProfession}
                  onChange={(e) => setFormProfession(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Como chegou / indicação
                </label>
                <input
                  value={formHowFound}
                  onChange={(e) => setFormHowFound(e.target.value)}
                  placeholder="Ex.: Instagram, indicação..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Responsável (se menor)
                </label>
                <input
                  value={formGuardian}
                  onChange={(e) => setFormGuardian(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  CPF do responsável (Receita Saúde)
                </label>
                <input
                  value={formGuardianCpf}
                  onChange={(e) => setFormGuardianCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Valor por sessão (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={formFee}
                  onChange={(e) => setFormFee(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tipo de pagamento
                </label>
                <select
                  value={formPaymentType}
                  onChange={(e) =>
                    setFormPaymentType(e.target.value as PaymentType)
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                >
                  <option value="particular">Particular</option>
                  <option value="convenio">Convênio</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Forma de cobrança
                </label>
                <select
                  value={formBillingMode}
                  onChange={(e) =>
                    setFormBillingMode(e.target.value as "mensal" | "sessao")
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                >
                  <option value="mensal">Mensal / pacote</option>
                  <option value="sessao">Por sessão (avulso)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Anotações gerais
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              {!editingPatientId && onSaveSlot && (
                <div className="rounded-2xl border border-salvia-200 bg-salvia-50/70 p-3 sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-petroleo-700">
                    <input
                      type="checkbox"
                      checked={formSlotEnabled}
                      onChange={(e) => setFormSlotEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-petroleo-600"
                    />
                    Já deixar horário fixo recorrente na Agenda
                  </label>
                  {formSlotEnabled && (
                    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <select
                        value={formSlotDay}
                        onChange={(e) => setFormSlotDay(Number(e.target.value))}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        {[1, 2, 3, 4, 5, 6].map((d) => (
                          <option key={d} value={d}>
                            {DAY_NAMES[d]}
                          </option>
                        ))}
                      </select>
                      <input
                        type="time"
                        value={formSlotTime}
                        onChange={(e) => setFormSlotTime(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                      <select
                        value={formSlotFreq}
                        onChange={(e) =>
                          setFormSlotFreq(e.target.value as Frequency)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="semanal">Semanal</option>
                        <option value="quinzenal">Quinzenal</option>
                      </select>
                      <select
                        value={formSlotModality}
                        onChange={(e) =>
                          setFormSlotModality(e.target.value as Modality)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="online">Online</option>
                        <option value="presencial">Presencial</option>
                      </select>
                      <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-4">
                        <label className="text-[11px] font-medium text-slate-600">
                          A partir de
                          <input
                            type="date"
                            value={formSlotStartDate}
                            onChange={(e) =>
                              setFormSlotStartDate(e.target.value)
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-normal"
                          />
                        </label>
                        <label className="text-[11px] font-medium text-slate-600">
                          Até (opcional)
                          <input
                            type="date"
                            value={formSlotEndDate}
                            onChange={(e) => setFormSlotEndDate(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-normal"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowNewModal(false);
                  setEditingPatientId(null);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                {editingPatientId ? "Salvar alterações" : "Cadastrar"}
              </button>
            </div>
          </form>
        </div>,
          document.body
        )}

      {showImport && onReplaceData && (
        <ImportModal
          data={data}
          onClose={() => setShowImport(false)}
          onImportBoth={(patients, payments) => {
            onReplaceData(
              {
                ...data,
                patients: [...patients, ...data.patients],
                payments: [...data.payments, ...payments],
              },
              `Importados ${patients.length} paciente(s) e ${payments.length} lançamento(s)!`
            );
            setShowImport(false);
          }}
        />
      )}
    </div>
  );
}
