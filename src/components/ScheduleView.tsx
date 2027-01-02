"use client";

import { useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  List,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { AppData, Frequency, Modality, RecurringSlot } from "@/lib/types";
import { SharedOccupancySlot } from "@/lib/roomSharing";
import { downloadCalendarIcs } from "@/lib/ics";
import {
  buildGoogleCalendarUrl,
  buildWhatsAppUrl,
  DAY_NAMES,
  DAY_SHORT,
  formatName,
  generateId,
  pluralize,
  toISODate,
} from "@/lib/utils";

interface ScheduleViewProps {
  data: AppData;
  discreet: boolean;
  sharedOccupancy?: SharedOccupancySlot[];
  onAddSlot: (slot: RecurringSlot) => void;
  onUpdateSlot: (slot: RecurringSlot) => void;
  onDeleteSlot: (slotId: string) => void;
  onGenerateWeekSessions: () => void;
  onGenerateMonthSessions: (year: number, monthIndex: number) => void;
  onCopyText: (text: string, label: string) => void;
  onSelectPatient: (patientId: string) => void;
}

export function ScheduleView({
  data,
  discreet,
  sharedOccupancy = [],
  onAddSlot,
  onUpdateSlot,
  onDeleteSlot,
  onGenerateWeekSessions,
  onGenerateMonthSessions,
  onCopyText,
  onSelectPatient,
}: ScheduleViewProps) {
  const [showModal, setShowModal] = useState(false);
  const [viewMode, setViewMode] = useState<"semana" | "mes" | "lista">("semana");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDateISO, setSelectedDateISO] = useState(() => toISODate(new Date()));
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [mobileDay, setMobileDay] = useState<number>(() => {
    const d = new Date().getDay();
    return d >= 1 && d <= 5 ? d : 1;
  });
  const [patientId, setPatientId] = useState(
    data.patients.find((p) => p.status === "ativo")?.id || ""
  );
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [time, setTime] = useState("09:00");
  const [modality, setModality] = useState<Modality>("online");
  const [frequency, setFrequency] = useState<Frequency>("semanal");
  const [startDate, setStartDate] = useState(toISODate(new Date()));
  const [endDate, setEndDate] = useState("");
  const [slotError, setSlotError] = useState<string | null>(null);

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const workDays = data.settings.workDays.length
    ? data.settings.workDays
    : [1, 2, 3, 4, 5];

  const hours: string[] = [];
  for (let h = data.settings.startHour; h <= data.settings.endHour; h++) {
    hours.push(`${String(h).padStart(2, "0")}:00`);
  }

  const slotAt = (day: number, hour: string) =>
    data.recurringSlots.filter((s) => s.dayOfWeek === day && s.time === hour);

  const sharedAt = (day: number, hour: string) =>
    sharedOccupancy.filter((s) => s.day_of_week === day && s.time === hour);

  const onlineCount = data.recurringSlots.filter(
    (s) => s.modality === "online"
  ).length;
  const totalPossible = workDays.length * hours.length;
  const freeCount = Math.max(0, totalPossible - data.recurringSlots.length);

  const buildFreeSlotsMessage = () => {
    const samples: string[] = [];
    for (const day of workDays) {
      const freeHours = hours.filter((h) => slotAt(day, h).length === 0);
      if (freeHours.length > 0) {
        samples.push(`• ${DAY_NAMES[day]}: ${freeHours.slice(0, 3).join(", ")}`);
      }
    }
    const listText = samples.join("\n");
    const template = data.settings.msgFreeSlotsTemplate?.trim();
    if (template) {
      return template.replaceAll("{horarios}", listText);
    }
    return `Oi! Seguem meus horários livres disponíveis para atendimento:\n\n${listText}\n\nQual fica melhor para você?`;
  };

  const nextDateForWeekday = (weekday: number) => {
    const d = new Date();
    const diff = (weekday + 7 - d.getDay()) % 7;
    d.setDate(d.getDate() + diff);
    return toISODate(d);
  };

  const openNewSlot = (presetDay?: number, presetTime?: string) => {
    setEditingSlotId(null);
    setPatientId(data.patients.find((p) => p.status === "ativo")?.id || data.patients[0]?.id || "");
    if (presetDay) setDayOfWeek(presetDay);
    if (presetTime) setTime(presetTime);
    setModality("online");
    setFrequency("semanal");
    setStartDate(toISODate(new Date()));
    setEndDate("");
    setSlotError(null);
    setShowModal(true);
  };

  const openEditSlot = (slot: RecurringSlot) => {
    setEditingSlotId(slot.id);
    setPatientId(slot.patientId);
    setDayOfWeek(slot.dayOfWeek);
    setTime(slot.time);
    setModality(slot.modality);
    setFrequency(slot.frequency);
    setStartDate(slot.startDate || toISODate(new Date()));
    setEndDate(slot.endDate || "");
    setSlotError(null);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return;
    if (startDate && endDate && endDate < startDate) {
      setSlotError("A data final ('Até') não pode ser anterior à data inicial ('A partir de').");
      return;
    }
    const conflicts = data.recurringSlots.filter(
      (s) =>
        s.id !== editingSlotId &&
        s.dayOfWeek === dayOfWeek &&
        s.time === time
    );
    if (conflicts.length > 0) {
      const names = conflicts
        .map((c) => `${patientMap.get(c.patientId)?.name || "Paciente"} (${c.frequency})`)
        .join(", ");
      const allowOverlap = window.confirm(
        `Atenção: já existe atendimento fixo em ${DAY_NAMES[dayOfWeek]} às ${time} com: ${names}.\n\nDeseja salvar mesmo assim (ex.: horários quinzenais alternados)?`
      );
      if (!allowOverlap) return;
    }
    setSlotError(null);
    const payload: RecurringSlot = {
      id: editingSlotId || generateId("slot"),
      patientId,
      dayOfWeek,
      time,
      modality,
      frequency,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };
    if (editingSlotId) {
      onUpdateSlot(payload);
    } else {
      onAddSlot(payload);
    }
    setShowModal(false);
    setEditingSlotId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Agenda semanal
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {pluralize(data.recurringSlots.length, "horário fixo", "horários fixos")} ({onlineCount}{" "}
            online) · {pluralize(freeCount, "horário livre", "horários livres")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={buildWhatsAppUrl(buildFreeSlotsMessage())}
            target="_blank"
            rel="noreferrer"
            title="Enviar lista de horários livres pelo WhatsApp"
            className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-sm hover:bg-emerald-100 sm:text-sm"
          >
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            Horários no WhatsApp
          </a>

          <button
            onClick={() =>
              onCopyText(
                buildFreeSlotsMessage(),
                "Lista de horários livres copiada!"
              )
            }
            title="Copiar lista de horários livres"
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:text-sm"
          >
            <Copy className="h-4 w-4 text-slate-500" />
            Copiar livres
          </button>

          <button
            onClick={() => downloadCalendarIcs(data)}
            title="Baixar agenda (.ics) para Google Agenda, iPhone ou Outlook"
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:text-sm"
          >
            <Download className="h-4 w-4 text-slate-500" />
            .ics
          </button>

          <button
            onClick={onGenerateWeekSessions}
            className="inline-flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 sm:text-sm"
          >
            <CalendarPlus className="h-4 w-4" />
            Gerar semana
          </button>

          <button
            onClick={() =>
              onGenerateMonthSessions(calendarMonth.year, calendarMonth.month)
            }
            className="inline-flex items-center gap-2 rounded-2xl border border-salvia-200 bg-salvia-50 px-3.5 py-2 text-xs font-semibold text-salvia-700 hover:bg-salvia-100 sm:text-sm"
          >
            <CalendarDays className="h-4 w-4" />
            Gerar mês
          </button>

          <button
            onClick={() => openNewSlot()}
            className="inline-flex items-center gap-2 rounded-2xl bg-petroleo-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-petroleo-700 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            Marcar horário
          </button>
        </div>
      </div>

      {/* Seletor de visualização */}
      <div className="inline-flex rounded-2xl border border-slate-200/80 bg-white p-1 shadow-sm">
        {(
          [
            { id: "semana", label: "Semana", icon: CalendarDays },
            { id: "mes", label: "Mês", icon: CalendarPlus },
            { id: "lista", label: "Lista", icon: List },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-petroleo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Visão Mês */}
      {viewMode === "mes" && (() => {
        const { year, month } = calendarMonth;
        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const startOffset = firstDay.getDay(); // 0=Dom ... 6=Sab
        const todayISO = toISODate(new Date());
        const monthLabel = firstDay.toLocaleDateString("pt-BR", {
          month: "long",
          year: "numeric",
        });

        const sessionsByDate = new Map<string, typeof data.sessions>();
        const existingKeys = new Set<string>();
        for (const s of data.sessions) {
          if (s.status === "cancelada") {
            existingKeys.add(`${s.patientId}|${s.date}|${s.time}`);
            continue;
          }
          existingKeys.add(`${s.patientId}|${s.date}|${s.time}`);
          const arr = sessionsByDate.get(s.date) || [];
          arr.push(s);
          sessionsByDate.set(s.date, arr);
        }

        // Projeta automaticamente horários recorrentes ativos (sem precisar clicar em "Gerar mês")
        for (let d = 1; d <= daysInMonth; d++) {
          const dt = new Date(year, month, d);
          const weekday = dt.getDay();
          const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          for (const slot of data.recurringSlots) {
            if (slot.dayOfWeek !== weekday) continue;
            if (slot.startDate && iso < slot.startDate) continue;
            if (slot.endDate && iso > slot.endDate) continue;
            if (slot.frequency === "quinzenal" && slot.startDate) {
              const anchorMs = new Date(`${slot.startDate}T12:00:00`).getTime();
              const targetMs = new Date(`${iso}T12:00:00`).getTime();
              const diffWeeks = Math.floor(Math.round((targetMs - anchorMs) / 86400000) / 7);
              if (diffWeeks % 2 !== 0) continue;
            }
            const key = `${slot.patientId}|${iso}|${slot.time}`;
            if (existingKeys.has(key)) continue;
            const patient = patientMap.get(slot.patientId);
            if (!patient || patient.status !== "ativo") continue;
            const arr = sessionsByDate.get(iso) || [];
            arr.push({
              id: `proj_${slot.id}_${iso}`,
              patientId: slot.patientId,
              date: iso,
              time: slot.time,
              modality: slot.modality,
              status: "agendada",
              priceSnapshot: patient.fee,
              quickNote: slot.frequency === "quinzenal" ? "Recorrente quinzenal" : "Recorrente semanal",
            });
            sessionsByDate.set(iso, arr);
          }
        }

        const cells: Array<{ iso: string | null; day: number | null }> = [];
        for (let i = 0; i < startOffset; i++) cells.push({ iso: null, day: null });
        for (let d = 1; d <= daysInMonth; d++) {
          const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          cells.push({ iso, day: d });
        }

        const selectedSessions = (sessionsByDate.get(selectedDateISO) || []).sort((a, b) =>
          a.time.localeCompare(b.time)
        );

        return (
          <div className="space-y-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold capitalize text-slate-900">
                  {monthLabel}
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      setCalendarMonth(({ year: y, month: m }) =>
                        m === 0 ? { year: y - 1, month: 11 } : { year: y, month: m - 1 }
                      )
                    }
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    aria-label="Mês anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      const now = new Date();
                      setCalendarMonth({ year: now.getFullYear(), month: now.getMonth() });
                      setSelectedDateISO(toISODate(now));
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Hoje
                  </button>
                  <button
                    onClick={() =>
                      setCalendarMonth(({ year: y, month: m }) =>
                        m === 11 ? { year: y + 1, month: 0 } : { year: y, month: m + 1 }
                      )
                    }
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    aria-label="Próximo mês"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((label) => (
                  <div key={label} className="py-1">
                    {label}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1">
                {cells.map((cell, idx) => {
                  if (!cell.iso || !cell.day) {
                    return <div key={`empty-${idx}`} className="h-14 sm:h-20" />;
                  }
                  const list = sessionsByDate.get(cell.iso) || [];
                  const isToday = cell.iso === todayISO;
                  const isSelected = cell.iso === selectedDateISO;
                  return (
                    <button
                      key={cell.iso}
                      onClick={() => setSelectedDateISO(cell.iso!)}
                      className={`flex h-14 flex-col items-start rounded-2xl border p-1.5 text-left transition sm:h-20 sm:p-2 ${
                        isSelected
                          ? "border-petroleo-600 bg-petroleo-50"
                          : isToday
                            ? "border-salvia-400 bg-salvia-50/70"
                            : "border-slate-100 bg-slate-50/40 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`text-xs font-semibold ${
                          isToday ? "text-salvia-700" : "text-slate-700"
                        }`}
                      >
                        {cell.day}
                      </span>
                      {list.length > 0 && (
                        <div className="mt-auto flex flex-wrap gap-1">
                          <span className="inline-flex items-center rounded-full bg-petroleo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {list.length}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
              <h4 className="text-sm font-semibold text-slate-900">
                Sessões em{" "}
                {new Date(`${selectedDateISO}T12:00:00`).toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </h4>
              {selectedSessions.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  Nenhuma sessão agendada neste dia.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {selectedSessions.map((s) => {
                    const p = patientMap.get(s.patientId);
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          <span className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-petroleo-600 shadow-sm">
                            {s.time}
                          </span>
                          <button
                            onClick={() => onSelectPatient(s.patientId)}
                            className="font-semibold text-slate-900 hover:underline"
                          >
                            {formatName(p?.name || "Paciente", discreet)}
                          </button>
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          {s.modality === "online" ? "Online" : "Presencial"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Visão Lista */}
      {viewMode === "lista" && (() => {
        const today = new Date();
        const todayISO = toISODate(today);
        const realUpcoming = data.sessions.filter(
          (s) => s.date >= todayISO && s.status !== "cancelada"
        );
        const existingKeys = new Set(
          data.sessions.map((s) => `${s.patientId}|${s.date}|${s.time}`)
        );
        const projected: typeof data.sessions = [];
        for (let offset = 0; offset < 60; offset++) {
          const dt = new Date(today);
          dt.setDate(today.getDate() + offset);
          const iso = toISODate(dt);
          const weekday = dt.getDay();
          for (const slot of data.recurringSlots) {
            if (slot.dayOfWeek !== weekday) continue;
            if (slot.startDate && iso < slot.startDate) continue;
            if (slot.endDate && iso > slot.endDate) continue;
            if (slot.frequency === "quinzenal" && slot.startDate) {
              const anchorMs = new Date(`${slot.startDate}T12:00:00`).getTime();
              const targetMs = new Date(`${iso}T12:00:00`).getTime();
              const diffWeeks = Math.floor(Math.round((targetMs - anchorMs) / 86400000) / 7);
              if (diffWeeks % 2 !== 0) continue;
            }
            const key = `${slot.patientId}|${iso}|${slot.time}`;
            if (existingKeys.has(key)) continue;
            const patient = patientMap.get(slot.patientId);
            if (!patient || patient.status !== "ativo") continue;
            projected.push({
              id: `proj_${slot.id}_${iso}`,
              patientId: slot.patientId,
              date: iso,
              time: slot.time,
              modality: slot.modality,
              status: "agendada",
              priceSnapshot: patient.fee,
              quickNote: slot.frequency === "quinzenal" ? "Recorrente quinzenal" : "Recorrente semanal",
            });
          }
        }
        const upcoming = [...realUpcoming, ...projected].sort((a, b) =>
          `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
        );

        const grouped = new Map<string, typeof upcoming>();
        for (const s of upcoming) {
          const arr = grouped.get(s.date) || [];
          arr.push(s);
          grouped.set(s.date, arr);
        }

        return (
          <div className="space-y-4">
            {upcoming.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Nenhuma próxima sessão agendada. Clique em{" "}
                <strong>Gerar semana</strong> na visualização de semana ou adicione
                uma nova sessão em <strong>Hoje</strong>.
              </div>
            ) : (
              Array.from(grouped.entries()).map(([dateISO, items]) => (
                <div
                  key={dateISO}
                  className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
                >
                  <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-petroleo-600">
                    {new Date(`${dateISO}T12:00:00`).toLocaleDateString("pt-BR", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </h4>
                  <div className="space-y-2">
                    {items.map((s) => {
                      const p = patientMap.get(s.patientId);
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-sm"
                        >
                          <div className="flex items-center gap-3">
                            <span className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-petroleo-600 shadow-sm">
                              {s.time}
                            </span>
                            <button
                              onClick={() => onSelectPatient(s.patientId)}
                              className="font-semibold text-slate-900 hover:underline"
                            >
                              {formatName(p?.name || "Paciente", discreet)}
                            </button>
                          </div>
                          <span className="text-xs font-medium text-slate-500">
                            {s.modality === "online" ? "Online" : "Presencial"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        );
      })()}

      {/* Visão dia-a-dia para celular (Semana) */}
      <div className={viewMode === "semana" ? "space-y-3 md:hidden" : "hidden"}>
        <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm">
          {workDays.map((day) => (
            <button
              key={day}
              onClick={() => setMobileDay(day)}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                mobileDay === day
                  ? "bg-salvia-500 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {DAY_SHORT[day]}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {hours.map((hour) => {
            const slots = slotAt(mobileDay, hour);
            const partnerBlocks = sharedAt(mobileDay, hour);
            if (slots.length === 0 && partnerBlocks.length === 0) return null;
            return (
              <div
                key={`m-${mobileDay}-${hour}`}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm"
              >
                <span className="w-12 shrink-0 rounded-xl bg-teal-50 py-1.5 text-center text-xs font-bold text-teal-800">
                  {hour}
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  {partnerBlocks.map((b) => (
                    <div
                      key={b.id}
                      style={{ borderLeftStyle: "solid" }}
                      className="rounded-xl border border-dashed border-slate-400 border-l-4 border-l-slate-500 bg-slate-200/80 px-3 py-2 text-xs font-semibold text-slate-800"
                    >
                      Sala ocupada · {b.owner_label || "Colega"} ({b.frequency})
                    </div>
                  ))}
                  {slots.map((slot) => {
                    const patient = patientMap.get(slot.patientId);
                    const isOnline = slot.modality === "online";
                    return (
                      <div
                        key={slot.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border border-l-4 px-3 py-2 text-xs ${
                          isOnline
                            ? "border-amber-300 border-l-amber-500 bg-amber-100/80 text-amber-950"
                            : "border-emerald-300 border-l-emerald-600 bg-emerald-100/80 text-emerald-950"
                        }`}
                      >
                        <button
                          onClick={() => onSelectPatient(slot.patientId)}
                          className="truncate font-semibold"
                        >
                          {formatName(patient?.name || "Paciente", discreet)}
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-[10px] font-medium opacity-80">
                            {slot.frequency === "quinzenal" ? "Quinzenal" : isOnline ? "Online" : "Presencial"}
                          </span>
                          <button
                            onClick={() => openEditSlot(slot)}
                            title="Editar recorrência"
                            className="rounded p-1 hover:bg-white/70"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {data.recurringSlots.filter((s) => s.dayOfWeek === mobileDay).length ===
            0 &&
            sharedOccupancy.filter((s) => s.day_of_week === mobileDay).length ===
              0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                Nenhum horário marcado na {DAY_NAMES[mobileDay]}.
              </div>
            )}
        </div>
      </div>

      {/* Grade desktop/tablet (Semana) */}
      <div className={viewMode === "semana" ? "hidden overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-sm scrollbar-thin md:block" : "hidden"}>
        <div className="min-w-[720px]">
          <div
            className="grid border-b border-slate-200 bg-slate-50/70"
            style={{
              gridTemplateColumns: `72px repeat(${workDays.length}, minmax(0, 1fr))`,
            }}
          >
            <div className="p-3 text-xs font-medium text-slate-500">Hora</div>
            {workDays.map((day) => (
              <div
                key={day}
                className="border-l border-slate-200 p-3 text-center text-xs font-semibold text-slate-700"
              >
                {DAY_SHORT[day]}
              </div>
            ))}
          </div>

          {hours.map((hour) => (
            <div
              key={hour}
              className="grid border-b border-slate-100 last:border-b-0"
              style={{
                gridTemplateColumns: `72px repeat(${workDays.length}, minmax(0, 1fr))`,
              }}
            >
              <div className="flex items-start justify-center p-2.5 text-xs font-medium text-slate-500">
                {hour}
              </div>

              {workDays.map((day) => {
                const slots = slotAt(day, hour);
                const partnerBlocks = sharedAt(day, hour);
                return (
                  <div
                    key={`${day}-${hour}`}
                    className="min-h-[60px] border-l border-slate-100 p-1.5"
                  >
                    {slots.length === 0 && partnerBlocks.length === 0 ? (
                      <button
                        onClick={() => openNewSlot(day, hour)}
                        className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-transparent text-[11px] text-slate-300 transition hover:border-brand-200 hover:bg-brand-50/40 hover:text-brand-600"
                      >
                        + livre
                      </button>
                    ) : (
                      <div className="space-y-1">
                        {partnerBlocks.map((b) => (
                          <div
                            key={b.id}
                            style={{ borderLeftStyle: "solid" }}
                            className="rounded-lg border border-dashed border-slate-400 border-l-4 border-l-slate-500 bg-slate-200/80 px-2 py-1.5 text-[11px] font-semibold text-slate-800"
                          >
                            Sala ocupada
                            <span className="block truncate text-[10px] font-medium text-slate-600">
                              {b.owner_label || "Colega"} ({b.frequency})
                            </span>
                          </div>
                        ))}
                        {slots.map((slot) => {
                          const patient = patientMap.get(slot.patientId);
                          const isOnline = slot.modality === "online";
                          return (
                            <div
                              key={slot.id}
                              className={`group relative rounded-lg border border-l-4 p-2 text-xs transition ${
                                isOnline
                                  ? "border-amber-300 border-l-amber-500 bg-amber-100/80 text-amber-950"
                                  : "border-emerald-300 border-l-emerald-600 bg-emerald-100/80 text-emerald-950"
                              }`}
                            >
                              <button
                                onClick={() => onSelectPatient(slot.patientId)}
                                className="block w-full truncate pr-10 text-left font-semibold hover:underline"
                              >
                                {formatName(
                                  patient?.name || "Paciente",
                                  discreet
                                )}
                              </button>
                              <div className="mt-1 flex items-center gap-1.5 text-[10px] font-medium opacity-90">
                                {isOnline ? (
                                  <Video className="h-3 w-3 text-amber-700" />
                                ) : (
                                  <MapPin className="h-3 w-3 text-emerald-700" />
                                )}
                                <span>
                                  {slot.frequency === "quinzenal"
                                    ? "15 em 15 dias"
                                    : isOnline
                                      ? "Online"
                                      : "Presencial"}
                                </span>
                              </div>

                              <div className="absolute right-1 top-1 hidden items-center gap-0.5 group-hover:flex">
                                <button
                                  onClick={() => openEditSlot(slot)}
                                  title="Editar recorrência"
                                  className="rounded p-0.5 hover:bg-white/70"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <a
                                  href={buildGoogleCalendarUrl({
                                    title: `Sessão — ${patient?.name || "Paciente"}`,
                                    date: nextDateForWeekday(slot.dayOfWeek),
                                    time: slot.time,
                                    durationMinutes:
                                      data.settings.sessionDuration,
                                    details: `Horário ${slot.frequency} (${slot.modality})`,
                                    location: isOnline
                                      ? data.settings.onlineLink
                                      : data.settings.clinicName,
                                  })}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Enviar próxima data ao Google Agenda"
                                  className="rounded p-0.5 hover:bg-white/70"
                                >
                                  <CalendarPlus className="h-3 w-3" />
                                </a>
                                <button
                                  onClick={() => onDeleteSlot(slot.id)}
                                  title="Remover horário fixo"
                                  className="rounded p-0.5 text-rose-600 hover:bg-white/70"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Modal adicionar horário fixo */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-semibold text-slate-900">
              {editingSlotId ? "Editar horário fixo" : "Novo horário fixo"}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Defina dia, horário e se a sessão se repete semanalmente ou a cada 15 dias.
            </p>

            <div className="mt-4 space-y-3">
              {slotError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {slotError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {data.settings.clientTerm}
                </label>
                <select
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                >
                  {data.patients.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={p.status !== "ativo"}
                    >
                      {p.name}
                      {p.status !== "ativo" ? ` (${p.status})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Dia da semana
                  </label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    {workDays.map((d) => (
                      <option key={d} value={d}>
                        {DAY_NAMES[d]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Horário
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Modalidade
                  </label>
                  <select
                    value={modality}
                    onChange={(e) => setModality(e.target.value as Modality)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    <option value="presencial">Presencial</option>
                    <option value="online">Online</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Frequência
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as Frequency)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    <option value="semanal">Semanal (toda semana)</option>
                    <option value="quinzenal">Quinzenal (15 em 15 dias)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    A partir de {frequency === "quinzenal" ? "(âncora)" : "(opcional)"}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Até (opcional)
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-2">
              {editingSlotId ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSlot(editingSlotId);
                    setShowModal(false);
                    setEditingSlotId(null);
                  }}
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
                    setShowModal(false);
                    setEditingSlotId(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  {editingSlotId ? "Salvar alterações" : "Salvar horário"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
