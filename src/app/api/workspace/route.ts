import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  decryptJson,
  encryptJson,
  isEncryptedEnvelope,
} from "@/lib/serverCrypto";

function createUserClient(accessToken: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Variáveis do Supabase não configuradas.");
  }
  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

export async function GET(req: NextRequest) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const supabase = createUserClient(token);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("psico_workspaces")
      .select("data")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data?.data || Object.keys(data.data).length === 0) {
      return NextResponse.json({ data: null });
    }

    if (isEncryptedEnvelope(data.data)) {
      const decrypted = decryptJson(data.data);
      return NextResponse.json({ data: decrypted, encrypted: true });
    }

    // Compatibilidade com registros antigos ainda em JSON puro
    return NextResponse.json({ data: data.data, encrypted: false });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao carregar workspace.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const supabase = createUserClient(token);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
    }

    const body = (await req.json()) as {
      data?: unknown;
      allowEmptyOverwrite?: boolean;
    };
    if (!body || typeof body !== "object" || body.data === undefined) {
      return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
    }

    // Trava anti-sobrescrita vazia: impede apagar pacientes/sessões por acidente
    if (!body.allowEmptyOverwrite) {
      const incoming = body.data as {
        patients?: unknown[];
        sessions?: unknown[];
      };
      const incomingPatients = Array.isArray(incoming?.patients)
        ? incoming.patients.length
        : 0;
      const incomingSessions = Array.isArray(incoming?.sessions)
        ? incoming.sessions.length
        : 0;

      if (incomingPatients === 0 && incomingSessions === 0) {
        const { data: existingRow } = await supabase
          .from("psico_workspaces")
          .select("data")
          .eq("user_id", user.id)
          .maybeSingle();

        if (existingRow?.data && Object.keys(existingRow.data).length > 0) {
          const existing = isEncryptedEnvelope(existingRow.data)
            ? decryptJson<{ patients?: unknown[]; sessions?: unknown[] }>(
                existingRow.data
              )
            : (existingRow.data as {
                patients?: unknown[];
                sessions?: unknown[];
              });
          const existingPatients = Array.isArray(existing?.patients)
            ? existing.patients.length
            : 0;
          const existingSessions = Array.isArray(existing?.sessions)
            ? existing.sessions.length
            : 0;

          if (existingPatients > 0 || existingSessions > 0) {
            return NextResponse.json(
              {
                error:
                  "Bloqueado por segurança: tentativa de sobrescrever dados existentes com um workspace vazio.",
              },
              { status: 409 }
            );
          }
        }
      }
    }

    const encrypted = encryptJson(body.data);
    const { error } = await supabase.from("psico_workspaces").upsert(
      {
        user_id: user.id,
        data: encrypted,
      },
      { onConflict: "user_id" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, encrypted: true });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Erro ao salvar workspace.",
      },
      { status: 500 }
    );
  }
}
