import { AppData } from "./types";

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

function formatIcsLocalDateTime(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}00`;
}

function formatIcsUtcStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

/**
 * Gera um arquivo .ics (RFC 5545) com as sessões agendadas/realizadas
 * compatível com Google Agenda, Apple Calendar (iPhone) e Outlook.
 */
export function buildCalendarIcs(data: AppData): string {
  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const duration = data.settings.sessionDuration || 50;
  const nowStamp = formatIcsUtcStamp(new Date());
  const calendarName = data.settings.clinicName
    ? `${data.settings.clinicName} — Traço Psi`
    : "Agenda — Traço Psi";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Traco Psi//Agenda//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    "X-WR-TIMEZONE:America/Sao_Paulo",
  ];

  const activeSessions = data.sessions
    .filter((s) => s.status !== "cancelada")
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  for (const session of activeSessions) {
    const [y, mo, d] = session.date.split("-").map(Number);
    const [hh, mm] = session.time.split(":").map(Number);
    if (!y || !mo || !d || Number.isNaN(hh) || Number.isNaN(mm)) continue;

    const start = new Date(y, mo - 1, d, hh, mm);
    const end = new Date(start.getTime() + duration * 60_000);
    const patient = patientMap.get(session.patientId);
    const patientName = patient?.name || "Paciente";
    const location =
      session.modality === "online"
        ? data.settings.onlineLink || "Atendimento online"
        : data.settings.clinicName || "Consultório";
    const description =
      session.modality === "online"
        ? `Atendimento online${data.settings.onlineLink ? ` — Link: ${data.settings.onlineLink}` : ""}`
        : `Atendimento presencial — ${location}`;

    lines.push(
      "BEGIN:VEVENT",
      `UID:${session.id}@traco-psi`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${formatIcsLocalDateTime(start)}`,
      `DTEND:${formatIcsLocalDateTime(end)}`,
      `SUMMARY:${escapeIcsText(`Sessão — ${patientName}`)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      `LOCATION:${escapeIcsText(location)}`,
      "STATUS:CONFIRMED",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

export function downloadCalendarIcs(data: AppData): void {
  const content = buildCalendarIcs(data);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "agenda-traco-psi.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
