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

/** Busca os dados salvos da usuária autenticada na tabela `psico_workspaces`. */
export async function loadCloudWorkspace(
  userId: string
): Promise<AppData | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from("psico_workspaces")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data?.data || Object.keys(data.data).length === 0) {
    return null;
  }

  return data.data as AppData;
}

/** Salva (upsert) o snapshot completo da usuária autenticada em `psico_workspaces`. */
export async function saveCloudWorkspace(
  userId: string,
  appData: AppData
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.from("psico_workspaces").upsert(
    {
      user_id: userId,
      data: appData,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    throw error;
  }
}
