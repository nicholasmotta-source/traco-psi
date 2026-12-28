"use client";

import { AppData } from "./types";

const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/calendar.events",
].join(" ");
const BACKUP_FILE_NAME = "backup-consultorio-psicologia.json";

interface TokenResponse {
  access_token: string;
  expires_in: number;
  error?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

let scriptPromise: Promise<void> | null = null;

/** Carrega o Google Identity Services (OAuth 2.0 client-side, sem backend). */
export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Disponível apenas no navegador."));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Falha ao carregar o script do Google."))
      );
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Falha ao carregar o Google Identity Services."));
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/** Solicita um access token OAuth com escopo restrito drive.file. */
export async function requestDriveAccessToken(
  clientId: string,
  prompt: "" | "consent" = "consent"
): Promise<string> {
  const trimmed = clientId.trim();
  if (!trimmed) {
    throw new Error("Informe o Google OAuth Client ID antes de conectar.");
  }
  if (trimmed.startsWith("AIza") || !trimmed.includes(".apps.googleusercontent.com")) {
    throw new Error(
      "Formato inválido: use um 'ID do cliente OAuth' (termina com .apps.googleusercontent.com), e não uma Chave de API (AIza...)."
    );
  }
  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error("Google Identity Services indisponível.");
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: trimmed,
      scope: GOOGLE_SCOPES,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(response.error || "Não foi possível autorizar o Drive.")
          );
          return;
        }
        resolve(response.access_token);
      },
    });
    tokenClient.requestAccessToken({ prompt });
  });
}

/** Procura um backup existente criado por este app no Google Drive. */
async function findBackupFileId(accessToken: string): Promise<string | null> {
  const query = encodeURIComponent(
    `name = '${BACKUP_FILE_NAME}' and trashed = false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) return null;
  const json = (await res.json()) as { files?: { id: string }[] };
  return json.files?.[0]?.id ?? null;
}

/** Envia (ou atualiza) o arquivo JSON de backup no Google Drive do profissional. */
export async function uploadBackupToDrive(
  accessToken: string,
  data: AppData,
  existingFileId?: string
): Promise<{ fileId: string; syncedAt: string }> {
  const syncedAt = new Date().toISOString();
  const payload = JSON.stringify(
    {
      ...data,
      settings: { ...data.settings, lastDriveBackupAt: syncedAt },
    },
    null,
    2
  );

  const fileId = existingFileId || (await findBackupFileId(accessToken));
  const boundary = "-------consultorio_psico_boundary";
  const metadata = fileId
    ? { name: BACKUP_FILE_NAME }
    : { name: BACKUP_FILE_NAME, mimeType: "application/json" };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${payload}\r\n` +
    `--${boundary}--`;

  const url = fileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart&fields=id`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id`;

  const res = await fetch(url, {
    method: fileId ? "PATCH" : "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Erro ao enviar backup para o Drive: ${res.status} ${errText}`);
  }

  const saved = (await res.json()) as { id: string };
  return { fileId: saved.id, syncedAt };
}
