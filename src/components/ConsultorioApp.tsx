"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Eye,
  EyeOff,
  FileText,
  Home,
  LogOut,
  SlidersHorizontal,
  Undo2,
  Users,
  Wallet,
} from "lucide-react";
import {
  AppData,
  CustomDocTemplate,
  Modality,
  Patient,
  RecurringSlot,
  Session,
  SessionStatus,
  Settings,
} from "@/lib/types";
import { loadAppData, saveAppData } from "@/lib/storage";
import { createEmptyData, createSeedData } from "@/lib/seed";
import {
  getSupabaseClient,
  isSupabaseConfigured,
  loadCloudWorkspace,
  saveCloudWorkspace,
} from "@/lib/supabase";
import {
  listSharedRoomOccupancy,
  SharedOccupancySlot,
  syncMyRoomOccupancy,
} from "@/lib/roomSharing";
import { generateId, toISODate } from "@/lib/utils";
import { AuthGate } from "./AuthGate";
import { BrandLogo } from "./BrandLogo";
import { TodayView } from "./TodayView";
import { ScheduleView } from "./ScheduleView";
import { PatientsView } from "./PatientsView";
import { FinanceView } from "./FinanceView";
import { DocumentsView } from "./DocumentsView";
import { ReportsView } from "./ReportsView";
import { SettingsModal } from "./SettingsModal";
import { SessionRecordModal } from "./SessionRecordModal";

type TabId = "hoje" | "agenda" | "pacientes" | "financeiro" | "documentos" | "relatorios";

const RESET_MARKER_KEY = "traco_psi_reset_v2";

export function ConsultorioApp() {
  const [data, setData] = useState<AppData>(() => createEmptyData());
  const [hydrated, setHydrated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [localOnlyOverride, setLocalOnlyOverride] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [sharedOccupancy, setSharedOccupancy] = useState<SharedOccupancySlot[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>("hoje");
  const [discreet, setDiscreet] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    null
  );
  const [recordingSession, setRecordingSession] = useState<Session | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    undoData?: AppData;
  } | null>(null);

  // Modal rápido de nova sessão / edição de sessão agendada
  const [showNewSession, setShowNewSession] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [newSessionPatientId, setNewSessionPatientId] = useState("");
  const [newSessionDate, setNewSessionDate] = useState(toISODate(new Date()));
  const [newSessionTime, setNewSessionTime] = useState("10:00");
  const [newSessionModality, setNewSessionModality] =
    useState<Modality>("online");
  const [newSessionNote, setNewSessionNote] = useState("");

  useEffect(() => {
    const client = getSupabaseClient();
    const bootLocal = () => {
      const loaded = loadAppData();
      setData(loaded);
      setNewSessionPatientId(loaded.patients[0]?.id || "");
      setHydrated(true);
    };

    if (!client) {
      bootLocal();
      return;
    }

    if (
      typeof window !== "undefined" &&
      (window.location.hash.includes("type=recovery") ||
        window.location.search.includes("type=recovery"))
    ) {
      setRecoveryMode(true);
    }

    const { data: authSub } = client.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
      }
    });

    const initialize = async () => {
      // Reset único em todos os aparelhos já instalados (limpa demo local antiga e volta para tela de login)
      if (
        typeof window !== "undefined" &&
        !window.localStorage.getItem(RESET_MARKER_KEY) &&
        !window.location.hash.includes("type=recovery") &&
        !window.location.search.includes("type=recovery")
      ) {
        try {
          window.localStorage.removeItem("consultorio_psico_data_v1");
          window.localStorage.setItem(RESET_MARKER_KEY, "1");
          await client.auth.signOut();
        } catch {
          // ignora erro de storage/signOut
        }
        setUserId(null);
        setUserEmail(null);
        setData(createEmptyData());
        setHydrated(true);
        return;
      }

      const { data: sessionData } = await client.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        setHydrated(true);
        return;
      }
      setUserId(user.id);
      setUserEmail(user.email || null);
      try {
        const cloud = await loadCloudWorkspace(user.id);
        const initial = cloud ?? createEmptyData(user.email);
        setData(initial);
        setNewSessionPatientId(initial.patients[0]?.id || "");
        setCloudStatus("saved");
        if (!cloud) {
          await saveCloudWorkspace(user.id, initial);
        }
      } catch {
        setData(createEmptyData(user.email));
        setCloudStatus("error");
      } finally {
        setHydrated(true);
      }
    };

    initialize();

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!userId && !localOnlyOverride) return;
    saveAppData(data);

    if (!userId) return;
    setCloudStatus("saving");
    const timer = setTimeout(() => {
      Promise.all([
        saveCloudWorkspace(userId, data),
        syncMyRoomOccupancy(
          userId,
          data.recurringSlots,
          data.settings.practitionerName
        ),
      ])
        .then(() => setCloudStatus("saved"))
        .catch(() => setCloudStatus("error"));
    }, 600);
    return () => clearTimeout(timer);
  }, [data, hydrated, userId, localOnlyOverride]);

  useEffect(() => {
    if (!userId) {
      setSharedOccupancy([]);
      return;
    }
    listSharedRoomOccupancy(userId).then(setSharedOccupancy);
  }, [userId]);

  const refreshSharedOccupancy = () => {
    if (!userId) return;
    listSharedRoomOccupancy(userId).then(setSharedOccupancy);
  };

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("consultorio_psico_data_v1");
      }
    } catch {
      // ignora erro
    }
    setUserId(null);
    setUserEmail(null);
    setData(createEmptyData());
    setSelectedPatientId(null);
    setActiveTab("hoje");
    setCloudStatus("idle");
  };

  const showToast = (message: string, undoData?: AppData) => {
    setToast({ message, undoData });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const updateData = (
    next: AppData,
    message?: string,
    allowUndo = false
  ) => {
    const prev = data;
    setData(next);
    if (message) {
      showToast(message, allowUndo ? prev : undefined);
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast("Copie manualmente o texto exibido.");
    }
  };

  const handleUpdateSessionStatus = (
    sessionId: string,
    status: SessionStatus
  ) => {
    const next: AppData = {
      ...data,
      sessions: data.sessions.map((s) =>
        s.id === sessionId ? { ...s, status } : s
      ),
    };
    updateData(next, "Status da sessão atualizado.", true);
  };

  const handleSaveSessionRecord = (updated: Session) => {
    const next: AppData = {
      ...data,
      sessions: data.sessions.map((s) => (s.id === updated.id ? updated : s)),
    };
    updateData(next, "Registro da sessão salvo!", true);
  };

  const openNewSessionModal = () => {
    setEditingSessionId(null);
    setNewSessionPatientId(data.patients[0]?.id || "");
    setNewSessionDate(toISODate(new Date()));
    setNewSessionTime("10:00");
    setNewSessionModality("online");
    setNewSessionNote("");
    setShowNewSession(true);
  };

  const openEditSessionModal = (session: Session) => {
    setEditingSessionId(session.id);
    setNewSessionPatientId(session.patientId);
    setNewSessionDate(session.date);
    setNewSessionTime(session.time);
    setNewSessionModality(session.modality);
    setNewSessionNote(session.quickNote || "");
    setShowNewSession(true);
  };

  const handleDeleteSession = (sessionId: string) => {
    updateData(
      { ...data, sessions: data.sessions.filter((s) => s.id !== sessionId) },
      "Sessão removida.",
      true
    );
    setShowNewSession(false);
    setEditingSessionId(null);
    setNewSessionNote("");
  };

  const handleAddSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSessionId) {
      updateData(
        {
          ...data,
          sessions: data.sessions.map((s) =>
            s.id === editingSessionId
              ? {
                  ...s,
                  date: newSessionDate,
                  time: newSessionTime,
                  modality: newSessionModality,
                  quickNote: newSessionNote.trim() || undefined,
                }
              : s
          ),
        },
        "Sessão atualizada!",
        true
      );
      setShowNewSession(false);
      setEditingSessionId(null);
      setNewSessionNote("");
      return;
    }
    const patient = data.patients.find((p) => p.id === newSessionPatientId);
    if (!patient) return;
    const session: Session = {
      id: generateId("s"),
      patientId: patient.id,
      date: newSessionDate,
      time: newSessionTime,
      modality: newSessionModality,
      status: "agendada",
      priceSnapshot: patient.fee,
      quickNote: newSessionNote.trim() || undefined,
    };
    updateData(
      { ...data, sessions: [...data.sessions, session] },
      "Sessão adicionada!",
      true
    );
    setShowNewSession(false);
    setNewSessionNote("");
  };

  const handleAddSlot = (slot: RecurringSlot) => {
    updateData(
      { ...data, recurringSlots: [...data.recurringSlots, slot] },
      "Horário fixo salvo!",
      true
    );
  };

  const handleUpdateSlot = (slot: RecurringSlot) => {
    updateData(
      {
        ...data,
        recurringSlots: data.recurringSlots.map((s) =>
          s.id === slot.id ? slot : s
        ),
      },
      "Recorrência atualizada!",
      true
    );
  };

  const handleDeleteSlot = (slotId: string) => {
    updateData(
      {
        ...data,
        recurringSlots: data.recurringSlots.filter((s) => s.id !== slotId),
      },
      "Horário fixo removido.",
      true
    );
  };

  const handleGenerateWeekSessions = () => {
    const today = new Date();
    const monday = new Date(today);
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    monday.setDate(today.getDate() + diff);

    const added: Session[] = [];
    for (const slot of data.recurringSlots) {
      const target = new Date(monday);
      target.setDate(monday.getDate() + (slot.dayOfWeek - 1));
      const dateStr = toISODate(target);
      if (slot.startDate && dateStr < slot.startDate) continue;
      if (slot.endDate && dateStr > slot.endDate) continue;
      if (slot.frequency === "quinzenal" && slot.startDate) {
        const anchorMs = new Date(`${slot.startDate}T12:00:00`).getTime();
        const targetMs = new Date(`${dateStr}T12:00:00`).getTime();
        const diffDays = Math.round((targetMs - anchorMs) / 86400000);
        const diffWeeks = Math.floor(diffDays / 7);
        if (diffWeeks % 2 !== 0) continue;
      }
      const exists = data.sessions.some(
        (s) =>
          s.patientId === slot.patientId &&
          s.date === dateStr &&
          s.time === slot.time
      );
      if (exists) continue;
      const patient = data.patients.find((p) => p.id === slot.patientId);
      if (!patient || patient.status !== "ativo") continue;
      added.push({
        id: generateId("s"),
        patientId: patient.id,
        date: dateStr,
        time: slot.time,
        modality: slot.modality,
        status: "agendada",
        priceSnapshot: patient.fee,
      });
    }

    if (added.length === 0) {
      showToast("Todas as sessões desta semana já estão criadas.");
      return;
    }

    updateData(
      { ...data, sessions: [...data.sessions, ...added] },
      `${added.length} sessão(ões) gerada(s) para esta semana!`,
      true
    );
  };

  const handleGenerateMonthSessions = (year: number, monthIndex: number) => {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const added: Session[] = [];

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const target = new Date(year, monthIndex, dayNum);
      const weekday = target.getDay();
      const dateStr = toISODate(target);

      for (const slot of data.recurringSlots) {
        if (slot.dayOfWeek !== weekday) continue;
        if (slot.startDate && dateStr < slot.startDate) continue;
        if (slot.endDate && dateStr > slot.endDate) continue;
        if (slot.frequency === "quinzenal" && slot.startDate) {
          const anchorMs = new Date(`${slot.startDate}T12:00:00`).getTime();
          const targetMs = new Date(`${dateStr}T12:00:00`).getTime();
          const diffDays = Math.round((targetMs - anchorMs) / 86400000);
          const diffWeeks = Math.floor(diffDays / 7);
          if (diffWeeks % 2 !== 0) continue;
        }
        const exists =
          data.sessions.some(
            (s) =>
              s.patientId === slot.patientId &&
              s.date === dateStr &&
              s.time === slot.time
          ) ||
          added.some(
            (s) =>
              s.patientId === slot.patientId &&
              s.date === dateStr &&
              s.time === slot.time
          );
        if (exists) continue;
        const patient = data.patients.find((p) => p.id === slot.patientId);
        if (!patient || patient.status !== "ativo") continue;
        added.push({
          id: generateId("s"),
          patientId: patient.id,
          date: dateStr,
          time: slot.time,
          modality: slot.modality,
          status: "agendada",
          priceSnapshot: patient.fee,
        });
      }
    }

    if (added.length === 0) {
      showToast("Todas as sessões deste mês já estão criadas.");
      return;
    }

    updateData(
      { ...data, sessions: [...data.sessions, ...added] },
      `${added.length} sessão(ões) gerada(s) para ${String(monthIndex + 1).padStart(2, "0")}/${year}!`,
      true
    );
  };

  const handleSavePatient = (patient: Patient, initialSlot?: RecurringSlot) => {
    const exists = data.patients.some((p) => p.id === patient.id);
    const patients = exists
      ? data.patients.map((p) => (p.id === patient.id ? patient : p))
      : [patient, ...data.patients];
    const recurringSlots = initialSlot
      ? [...data.recurringSlots, initialSlot]
      : data.recurringSlots;
    updateData(
      { ...data, patients, recurringSlots },
      exists
        ? "Dados salvos!"
        : initialSlot
          ? `${data.settings.clientTerm} cadastrado com horário fixo!`
          : `${data.settings.clientTerm} cadastrado!`,
      true
    );
  };

  const handleDeletePatient = (id: string) => {
    updateData(
      {
        ...data,
        patients: data.patients.filter((p) => p.id !== id),
        recurringSlots: data.recurringSlots.filter((s) => s.patientId !== id),
      },
      "Cadastro removido.",
      true
    );
    if (selectedPatientId === id) setSelectedPatientId(null);
  };

  const handleMarkPaid = (
    patientId: string,
    month: string,
    amount: number,
    paymentId?: string
  ) => {
    const existing = paymentId
      ? data.payments.find((p) => p.id === paymentId)
      : data.payments.find(
          (p) =>
            p.patientId === patientId &&
            p.month === month &&
            p.status === "pendente"
        ) ||
        data.payments.find(
          (p) => p.patientId === patientId && p.month === month
        );
    const todayISO = toISODate(new Date());
    const payments = existing
      ? data.payments.map((p) =>
          p.id === existing.id
            ? { ...p, status: "pago" as const, paidAt: todayISO, amount }
            : p
        )
      : [
          ...data.payments,
          {
            id: generateId("pay"),
            patientId,
            month,
            amount,
            status: "pago" as const,
            paidAt: todayISO,
            receiptStatus: "pendente" as const,
            description: `Fechamento ${month}`,
          },
        ];
    updateData({ ...data, payments }, "Pagamento marcado como recebido!", true);
  };

  const handleUnmarkPaid = (patientId: string, month: string) => {
    const payments = data.payments.map((p) =>
      p.patientId === patientId && p.month === month
        ? { ...p, status: "pendente" as const, paidAt: undefined }
        : p
    );
    updateData({ ...data, payments }, "Pagamento revertido para pendente.", true);
  };

  const handleMarkBillingSent = (
    patientId: string,
    month: string,
    amount: number
  ) => {
    const existing = data.payments.find(
      (p) => p.patientId === patientId && p.month === month
    );
    const todayISO = toISODate(new Date());
    const payments = existing
      ? data.payments.map((p) =>
          p.id === existing.id ? { ...p, billingSentAt: todayISO } : p
        )
      : [
          ...data.payments,
          {
            id: generateId("pay"),
            patientId,
            month,
            amount,
            status: "pendente" as const,
            billingSentAt: todayISO,
            receiptStatus: "pendente" as const,
            description: `Fechamento ${month}`,
          },
        ];
    updateData({ ...data, payments });
  };

  const handleToggleSessionPaid = (sessionId: string) => {
    const sessions = data.sessions.map((s) =>
      s.id === sessionId ? { ...s, paid: !s.paid } : s
    );
    updateData({ ...data, sessions }, "Status da sessão atualizado.", true);
  };

  const handleMarkReceitaExported = (paymentIds: string[]) => {
    const todayISO = toISODate(new Date());
    const idSet = new Set(paymentIds);
    const payments = data.payments.map((p) =>
      idSet.has(p.id)
        ? {
            ...p,
            receitaSaudeExportedAt: todayISO,
            receiptStatus: "emitido" as const,
            receiptIssuedAt: todayISO,
          }
        : p
    );
    updateData(
      { ...data, payments },
      `${paymentIds.length} recibo(s) marcado(s) como exportado(s) para o Receita Saúde!`,
      true
    );
  };

  const handleToggleReceipt = (paymentId: string) => {
    const todayISO = toISODate(new Date());
    const payments = data.payments.map((p) => {
      if (p.id !== paymentId) return p;
      const nextStatus =
        p.receiptStatus === "emitido" ? "pendente" : "emitido";
      return {
        ...p,
        receiptStatus: nextStatus as "pendente" | "emitido",
        receiptIssuedAt: nextStatus === "emitido" ? todayISO : undefined,
      };
    });
    updateData({ ...data, payments }, "Status do recibo atualizado.", true);
  };

  const handleUpdateSettings = (settings: Settings) => {
    setData((prev) => ({ ...prev, settings }));
  };

  const pendingReceiptsCount = data.payments.filter(
    (p) => p.status === "pago" && p.receiptStatus === "pendente"
  ).length;

  const tabs: {
    id: TabId;
    label: string;
    icon: React.ReactNode;
    activeClass: string;
    badge?: number;
  }[] = [
    {
      id: "hoje",
      label: "Hoje",
      icon: <Home className="h-4 w-4" />,
      activeClass: "bg-petroleo-600 text-white shadow-sm",
    },
    {
      id: "agenda",
      label: "Agenda",
      icon: <CalendarDays className="h-4 w-4" />,
      activeClass: "bg-salvia-500 text-white shadow-sm",
    },
    {
      id: "pacientes",
      label: `${data.settings.clientTerm}s`,
      icon: <Users className="h-4 w-4" />,
      activeClass: "bg-petroleo-500 text-white shadow-sm",
    },
    {
      id: "financeiro",
      label: "Financeiro",
      icon: <Wallet className="h-4 w-4" />,
      activeClass: "bg-terracota-500 text-white shadow-sm",
      badge: pendingReceiptsCount || undefined,
    },
    {
      id: "documentos",
      label: "Docs",
      icon: <FileText className="h-4 w-4" />,
      activeClass: "bg-petroleo-700 text-white shadow-sm",
    },
    {
      id: "relatorios",
      label: "Relatórios",
      icon: <BarChart3 className="h-4 w-4" />,
      activeClass: "bg-salvia-600 text-white shadow-sm",
    },
  ];

  if (isSupabaseConfigured && !hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo size="lg" />
          <p className="font-display text-xl font-semibold text-slate-800">
            Traço Psi
          </p>
        </div>
      </div>
    );
  }

  if (
    isSupabaseConfigured &&
    hydrated &&
    (recoveryMode || (!userId && !localOnlyOverride))
  ) {
    return (
      <AuthGate
        initialMode={recoveryMode ? "reset" : "login"}
        onResetDone={async () => {
          setRecoveryMode(false);
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", window.location.pathname);
          }
          const client = getSupabaseClient();
          if (!client) return;
          const { data: sessionData } = await client.auth.getSession();
          const user = sessionData.session?.user;
          if (!user) return;
          const cloud = await loadCloudWorkspace(user.id);
          const initial = cloud ?? createEmptyData(user.email);
          setData(initial);
          setNewSessionPatientId(initial.patients[0]?.id || "");
          if (!cloud) await saveCloudWorkspace(user.id, initial);
          setUserEmail(user.email || null);
          setUserId(user.id);
          setCloudStatus("saved");
          showToast("Senha atualizada com sucesso!");
        }}
        onAuthenticated={async () => {
          const client = getSupabaseClient();
          if (!client) return;
          const { data: sessionData } = await client.auth.getSession();
          const user = sessionData.session?.user;
          if (!user) return;
          const cloud = await loadCloudWorkspace(user.id);
          const initial = cloud ?? createEmptyData(user.email);
          setData(initial);
          setNewSessionPatientId(initial.patients[0]?.id || "");
          if (!cloud) await saveCloudWorkspace(user.id, initial);
          setUserEmail(user.email || null);
          setUserId(user.id);
          setCloudStatus("saved");
        }}
        onContinueLocal={() => {
          const demo = loadAppData();
          setData(demo);
          setNewSessionPatientId(demo.patients[0]?.id || "");
          setRecoveryMode(false);
          setLocalOnlyOverride(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 border-b border-areia-border/80 bg-marfim/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo
              size="sm"
              showText
              subtitle={
                userId
                  ? cloudStatus === "saving"
                    ? "Salvando na nuvem..."
                    : cloudStatus === "error"
                      ? "Erro no sync (local)"
                      : "Nuvem sincronizada"
                  : `CRP ${data.settings.crp} · Local`
              }
            />
          </div>

          <nav className="hidden items-center gap-1 rounded-2xl border border-slate-200/70 bg-white/90 p-1 shadow-sm md:flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                  activeTab === tab.id
                    ? tab.activeClass
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 text-[10px] font-bold ${
                      activeTab === tab.id
                        ? "bg-white/25 text-white"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setDiscreet((d) => !d)}
              title={discreet ? "Desativar modo discreto" : "Ativar modo discreto"}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                discreet
                  ? "border-petroleo-600 bg-petroleo-600 text-white shadow-sm"
                  : "border-areia-border bg-white text-petroleo-600 hover:bg-areia-soft"
              }`}
            >
              {discreet ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
              <span className="hidden lg:inline">
                {discreet ? "Discreto" : "Modo discreto"}
              </span>
            </button>

            <button
              onClick={() => setShowSettings(true)}
              title="Ajustes e Backup"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            {userId && (
              <button
                onClick={handleSignOut}
                title={`Sair (${userEmail || "conta"})`}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Navegação inferior fixa no celular */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 pb-2 pt-1.5 backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition ${
                  active ? tab.activeClass : "text-slate-500"
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
                {tab.badge ? (
                  <span
                    className={`absolute right-2.5 top-1 rounded-full px-1.5 text-[9px] font-bold ${
                      active
                        ? "bg-white/30 text-white"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Conteúdo */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div key={activeTab} className="animate-fade-slide">
          {activeTab === "hoje" && (
            <TodayView
              data={data}
              discreet={discreet}
              onUpdateSessionStatus={handleUpdateSessionStatus}
              onOpenRecordSession={setRecordingSession}
              onEditSession={openEditSessionModal}
              onQuickAddSession={openNewSessionModal}
              onGoToTab={setActiveTab}
              onCopyText={handleCopyText}
              onSelectPatient={(id) => {
                setSelectedPatientId(id);
                setActiveTab("pacientes");
              }}
            />
          )}

          {activeTab === "agenda" && (
            <ScheduleView
              data={data}
              discreet={discreet}
              sharedOccupancy={sharedOccupancy}
              onAddSlot={handleAddSlot}
              onUpdateSlot={handleUpdateSlot}
              onDeleteSlot={handleDeleteSlot}
              onGenerateWeekSessions={handleGenerateWeekSessions}
              onGenerateMonthSessions={handleGenerateMonthSessions}
              onCopyText={handleCopyText}
              onSelectPatient={(id) => {
                setSelectedPatientId(id);
                setActiveTab("pacientes");
              }}
            />
          )}

          {activeTab === "pacientes" && (
            <PatientsView
              data={data}
              discreet={discreet}
              selectedPatientId={selectedPatientId}
              onSelectPatient={setSelectedPatientId}
              onSavePatient={handleSavePatient}
              onDeletePatient={handleDeletePatient}
              onOpenRecordSession={setRecordingSession}
              onDeleteSession={handleDeleteSession}
              onSaveSlot={handleAddSlot}
              onReplaceData={(next, msg) => updateData(next, msg, true)}
            />
          )}

          {activeTab === "financeiro" && (
            <FinanceView
              data={data}
              discreet={discreet}
              onMarkPaid={handleMarkPaid}
              onUnmarkPaid={handleUnmarkPaid}
              onMarkBillingSent={handleMarkBillingSent}
              onToggleSessionPaid={handleToggleSessionPaid}
              onToggleReceipt={handleToggleReceipt}
              onMarkReceitaExported={handleMarkReceitaExported}
              onQuickSavePatientCpf={(patientId, cpf) => {
                updateData(
                  {
                    ...data,
                    patients: data.patients.map((p) =>
                      p.id === patientId ? { ...p, cpf: cpf.trim() } : p
                    ),
                  },
                  "CPF atualizado!",
                  true
                );
              }}
              onCopyText={handleCopyText}
            />
          )}

          {activeTab === "documentos" && (
            <DocumentsView
              data={data}
              discreet={discreet}
              onCopyText={handleCopyText}
              onSaveCustomDoc={(doc: CustomDocTemplate) =>
                updateData(
                  { ...data, customDocs: [...(data.customDocs || []), doc] },
                  "Modelo de documento salvo!",
                  true
                )
              }
              onDeleteCustomDoc={(docId: string) =>
                updateData(
                  {
                    ...data,
                    customDocs: (data.customDocs || []).filter(
                      (d) => d.id !== docId
                    ),
                  },
                  "Modelo excluído.",
                  true
                )
              }
            />
          )}

          {activeTab === "relatorios" && (
            <ReportsView data={data} discreet={discreet} />
          )}
        </div>
      </main>

      {/* Modal Nova Sessão */}
      {showNewSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleAddSessionSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-semibold text-slate-900">
              {editingSessionId ? "Editar sessão agendada" : "Nova sessão avulsa"}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {data.settings.clientTerm}
                </label>
                <select
                  required
                  disabled={Boolean(editingSessionId)}
                  value={newSessionPatientId}
                  onChange={(e) => setNewSessionPatientId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-600"
                >
                  {data.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={newSessionDate}
                    onChange={(e) => setNewSessionDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Horário
                  </label>
                  <input
                    type="time"
                    required
                    value={newSessionTime}
                    onChange={(e) => setNewSessionTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Modalidade
                </label>
                <select
                  value={newSessionModality}
                  onChange={(e) =>
                    setNewSessionModality(e.target.value as Modality)
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="online">Online</option>
                  <option value="presencial">Presencial</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Lembrete rápido (opcional)
                </label>
                <input
                  value={newSessionNote}
                  onChange={(e) => setNewSessionNote(e.target.value)}
                  placeholder="Ex.: confirmar retorno escolar"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between gap-2">
              {editingSessionId ? (
                <button
                  type="button"
                  onClick={() => handleDeleteSession(editingSessionId)}
                  className="rounded-xl border border-rose-200 px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  Excluir
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewSession(false);
                    setEditingSessionId(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  {editingSessionId ? "Salvar alterações" : "Adicionar"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal Ajustes & Backup */}
      {showSettings && (
        <SettingsModal
          data={data}
          userId={userId}
          userEmail={userEmail}
          onClose={() => setShowSettings(false)}
          onUpdateSettings={handleUpdateSettings}
          onReplaceData={(next, msg) => updateData(next, msg, true)}
          onRefreshSharedOccupancy={refreshSharedOccupancy}
          onNotify={(msg) => showToast(msg)}
        />
      )}

      {/* Modal Registro Estruturado da Sessão (100% local, sem IA em nuvem) */}
      {recordingSession && (
        <SessionRecordModal
          session={recordingSession}
          patientName={
            data.patients.find((p) => p.id === recordingSession.patientId)
              ?.name || "Paciente"
          }
          discreet={discreet}
          onClose={() => setRecordingSession(null)}
          onSave={handleSaveSessionRecord}
        />
      )}

      {/* Toast com Desfazer */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
          <span>{toast.message}</span>
          {toast.undoData && (
            <button
              onClick={() => {
                setData(toast.undoData!);
                setToast(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-xs font-medium hover:bg-white/25"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
