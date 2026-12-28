"use client";

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { AppData } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes("SEU-PROJETO") &&
    !SUPABASE_ANON_KEY.includes("SUA-ANON-KEY")
);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return cachedClient;
}

/** Busca os dados salvos da usuária autenticada via API protegida (AES-256-GCM). */
export async function loadCloudWorkspace(
  _userId: string
): Promise<AppData | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data: sessionData } = await client.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return null;

  const res = await fetch("/api/workspace", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Não foi possível carregar os dados da nuvem.");
  }

  const json = (await res.json()) as { data?: AppData | null };
  if (!json.data || Object.keys(json.data).length === 0) {
    return null;
  }

  return json.data;
}

/** Salva (upsert) o snapshot completo criptografado em `psico_workspaces`. */
export async function saveCloudWorkspace(
  _userId: string,
  appData: AppData
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { data: sessionData } = await client.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return;

  const res = await fetch("/api/workspace", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ data: appData }),
  });

  if (!res.ok) {
    throw new Error("Não foi possível salvar os dados na nuvem.");
  }
}
