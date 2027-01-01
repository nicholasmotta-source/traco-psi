import { AppData, Patient, Session } from "./types";
import { formatCpfFull, formatCurrency } from "./utils";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDateBr(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function slugify(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "paciente"
  );
}

const STATUS_LABEL: Record<Session["status"], string> = {
  agendada: "Agendada",
  confirmada: "Confirmada",
  realizada: "Realizada",
  falta_avisada: "Falta avisada",
  falta_cobrada: "Falta cobrada",
  cancelada: "Cancelada",
};

/** Exporta os dados completos de um único paciente em JSON (portabilidade LGPD). */
export function exportPatientRecordJson(
  data: AppData,
  patient: Patient,
  includePrivateNotes = true
): void {
  const sessions = data.sessions
    .filter((s) => s.patientId === patient.id)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .map((s) =>
      includePrivateNotes ? s : { ...s, privateNote: undefined }
    );
  const recurringSlots = data.recurringSlots.filter(
    (r) => r.patientId === patient.id
  );
  const payments = data.payments
    .filter((p) => p.patientId === patient.id)
    .sort((a, b) => a.month.localeCompare(b.month));

  const payload = {
    exportedAt: new Date().toISOString(),
    source: "Traço Psi",
    includesPrivateNotes: includePrivateNotes,
    practitioner: {
      name: data.settings.practitionerName,
      crp: data.settings.crp,
      city: data.settings.city,
      clinicName: data.settings.clinicName,
    },
    patient,
    recurringSlots,
    sessions,
    payments,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `prontuario-${slugify(patient.name)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Abre janela formatada para impressão/PDF do prontuário de um único paciente.
 * Por padrão, exclui notas privadas (alinhado às normas CFP).
 */
export function printPatientRecordPdf(
  data: AppData,
  patient: Patient,
  includePrivateNotes = false
): boolean {
  const win = window.open("", "_blank", "width=900,height=720");
  if (!win) return false;

  const sessions = data.sessions
    .filter((s) => s.patientId === patient.id)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  const generatedAt = new Date().toLocaleString("pt-BR");
  const clinicTitle = data.settings.clinicName || "Consultório de Psicologia";

  const infoRows: Array<[string, string]> = [
    ["Nome completo", patient.name],
    ["CPF", patient.cpf ? formatCpfFull(patient.cpf) : "Não informado"],
    ["Telefone", patient.phone || "Não informado"],
    ["E-mail", patient.email || "Não informado"],
    ["Data de nascimento", patient.birthDate ? formatDateBr(patient.birthDate) : "Não informado"],
    ["Início do acompanhamento", patient.startDate ? formatDateBr(patient.startDate) : "Não informado"],
    ["Status", patient.status],
    ["Modalidade / Valor", `${patient.paymentType} · ${formatCurrency(patient.fee)}`],
  ];
  if (patient.guardianName) {
    infoRows.push([
      "Responsável legal",
      `${patient.guardianName}${patient.guardianCpf ? ` (${formatCpfFull(patient.guardianCpf)})` : ""}`,
    ]);
  }
  if (patient.emergencyContact) {
    infoRows.push(["Contato de emergência", patient.emergencyContact]);
  }

  const sessionsHtml =
    sessions.length === 0
      ? `<p class="empty">Nenhuma sessão registrada.</p>`
      : sessions
          .map((s) => {
            const parts: string[] = [];
            if (s.summary) {
              parts.push(`<p><strong>Resumo:</strong> ${escapeHtml(s.summary)}</p>`);
            }
            if (s.agreements && s.agreements.length > 0) {
              parts.push(
                `<p><strong>Combinados:</strong> ${escapeHtml(s.agreements.join("; "))}</p>`
              );
            }
            if (s.procedures && s.procedures.length > 0) {
              parts.push(
                `<p><strong>Técnicas / Procedimentos:</strong> ${escapeHtml(s.procedures.join("; "))}</p>`
              );
            }
            if (s.followUps && s.followUps.length > 0) {
              parts.push(
                `<p><strong>Encaminhamentos / Retomar:</strong> ${escapeHtml(s.followUps.join("; "))}</p>`
              );
            }
            if (s.quickNote) {
              parts.push(`<p><strong>Nota rápida:</strong> ${escapeHtml(s.quickNote)}</p>`);
            }
            if (includePrivateNotes && s.privateNote) {
              parts.push(
                `<p class="private"><strong>Nota privada do profissional:</strong> ${escapeHtml(s.privateNote)}</p>`
              );
            }
            const body =
              parts.length > 0
                ? parts.join("\n")
                : `<p class="muted">Sem registro textual nesta sessão.</p>`;

            return `
              <article class="session">
                <header class="session-head">
                  <strong>${escapeHtml(formatDateBr(s.date))} às ${escapeHtml(s.time)}</strong>
                  <span class="meta">${escapeHtml(s.modality)} · ${escapeHtml(STATUS_LABEL[s.status] || s.status)}</span>
                </header>
                <div class="session-body">${body}</div>
              </article>
            `;
          })
          .join("\n");

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Prontuário — ${escapeHtml(patient.name)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 32px;
      line-height: 1.5;
      font-size: 13px;
    }
    .doc-header {
      border-bottom: 2px solid #0f766e;
      padding-bottom: 14px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
    }
    .doc-header h1 { margin: 0; font-size: 20px; color: #0f172a; }
    .doc-header .sub { margin: 2px 0 0; color: #475569; font-size: 12px; }
    .doc-header .right { text-align: right; font-size: 11px; color: #64748b; }
    h2 {
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #0f766e;
      margin: 22px 0 10px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 20px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
    }
    .info-grid div { font-size: 12px; }
    .info-grid span { color: #64748b; display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.03em; }
    .notes {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 14px;
      white-space: pre-wrap;
    }
    .session {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 10px;
      break-inside: avoid;
    }
    .session-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
      border-bottom: 1px dashed #e2e8f0;
      padding-bottom: 4px;
    }
    .meta { color: #475569; font-size: 11px; text-transform: capitalize; }
    .session-body p { margin: 4px 0; }
    .private { color: #475569; font-style: italic; background: #fffbeb; padding: 4px 8px; border-radius: 4px; }
    .muted, .empty { color: #64748b; font-style: italic; }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
    .no-print { margin-bottom: 16px; }
    .print-btn {
      background: #0f766e;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    @media print {
      body { padding: 16px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">Imprimir / Salvar em PDF</button>
  </div>
  <header class="doc-header">
    <div>
      <h1>Prontuário Psicológico</h1>
      <p class="sub">${escapeHtml(clinicTitle)} · ${escapeHtml(data.settings.practitionerName)}${data.settings.crp ? ` (CRP ${escapeHtml(data.settings.crp)})` : ""}</p>
    </div>
    <div class="right">
      <div>Emitido em ${escapeHtml(generatedAt)}</div>
      <div>${includePrivateNotes ? "Inclui notas privadas" : "Sem notas privadas"}</div>
    </div>
  </header>

  <h2>Identificação</h2>
  <div class="info-grid">
    ${infoRows.map(([k, v]) => `<div><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></div>`).join("")}
  </div>

  ${
    patient.notes?.trim()
      ? `<h2>Anotações gerais</h2><div class="notes">${escapeHtml(patient.notes)}</div>`
      : ""
  }

  <h2>Registro de sessões (${sessions.length})</h2>
  ${sessionsHtml}

  <footer class="footer">
    <span>Documento confidencial — protegido por sigilo profissional e LGPD.</span>
    <span>${escapeHtml(data.settings.city || "")}</span>
  </footer>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  return true;
}
