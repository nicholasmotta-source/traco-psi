"use client";

import { getSupabaseClient } from "./supabase";
import { RecurringSlot } from "./types";

export interface RoomShare {
  id: string;
  requester_id: string;
  requester_email: string;
  partner_email: string;
  partner_id: string | null;
  status: "pendente" | "aceito" | "recusado";
  created_at: string;
}

export interface SharedOccupancySlot {
  id: string;
  owner_id: string;
  day_of_week: number;
  time: string;
  frequency: "semanal" | "quinzenal";
  owner_name?: string | null;
  owner_label?: string;
}

function emailToDisplayName(email?: string | null): string {
  if (!email) return "Colega";
  const local = email.split("@")[0] || "";
  const parts = local
    .split(/[._-]+/)
    .map((p) => p.replace(/\d+/g, "").trim())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return "Colega";
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

export async function listRoomShares(): Promise<RoomShare[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from("psico_room_shares")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []) as RoomShare[];
}

export async function sendRoomShareInvite(
  requesterId: string,
  requesterEmail: string,
  partnerEmail: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase não configurado.");
  const { error } = await client.from("psico_room_shares").insert({
    requester_id: requesterId,
    requester_email: requesterEmail.trim().toLowerCase(),
    partner_email: partnerEmail.trim().toLowerCase(),
    status: "pendente",
  });
  if (error) throw error;
}

export async function respondRoomShareInvite(
  shareId: string,
  partnerId: string,
  status: "aceito" | "recusado"
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase não configurado.");
  const { error } = await client
    .from("psico_room_shares")
    .update({ partner_id: partnerId, status })
    .eq("id", shareId);
  if (error) throw error;
}

export async function removeRoomShare(shareId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase não configurado.");
  const { error } = await client
    .from("psico_room_shares")
    .delete()
    .eq("id", shareId);
  if (error) throw error;
}

/** Publica apenas horários presenciais (dia, hora, frequência e nome da profissional — sem nenhum dado de paciente). */
export async function syncMyRoomOccupancy(
  userId: string,
  recurringSlots: RecurringSlot[],
  ownerName?: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const presencialSlots = recurringSlots.filter(
    (s) => s.modality === "presencial"
  );

  await client.from("psico_room_occupancy").delete().eq("owner_id", userId);

  if (presencialSlots.length === 0) return;

  const cleanName = ownerName?.trim() || null;
  const rowsWithName = presencialSlots.map((s) => ({
    owner_id: userId,
    day_of_week: s.dayOfWeek,
    time: s.time,
    frequency: s.frequency,
    owner_name: cleanName,
  }));

  const { error } = await client
    .from("psico_room_occupancy")
    .insert(rowsWithName);

  // Compatibilidade caso a coluna owner_name ainda não exista no Supabase
  if (error && /owner_name/i.test(error.message)) {
    const baseRows = presencialSlots.map((s) => ({
      owner_id: userId,
      day_of_week: s.dayOfWeek,
      time: s.time,
      frequency: s.frequency,
    }));
    await client.from("psico_room_occupancy").insert(baseRows);
  }
}

/** Busca apenas os blocos ocupados das colegas com convite aceito, priorizando o nome do cadastro. */
export async function listSharedRoomOccupancy(
  myUserId: string
): Promise<SharedOccupancySlot[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  let result = await client
    .from("psico_room_occupancy")
    .select("id, owner_id, day_of_week, time, frequency, owner_name")
    .neq("owner_id", myUserId);

  if (result.error && /owner_name/i.test(result.error.message)) {
    result = (await client
      .from("psico_room_occupancy")
      .select("id, owner_id, day_of_week, time, frequency")
      .neq("owner_id", myUserId)) as typeof result;
  }

  const shares = await listRoomShares().catch(() => [] as RoomShare[]);
  if (result.error) return [];

  const labelByOwnerId = new Map<string, string>();
  for (const s of shares) {
    if (s.status !== "aceito") continue;
    if (s.requester_id === myUserId && s.partner_id) {
      labelByOwnerId.set(s.partner_id, emailToDisplayName(s.partner_email));
    } else if (s.partner_id === myUserId && s.requester_id) {
      labelByOwnerId.set(s.requester_id, emailToDisplayName(s.requester_email));
    }
  }

  return ((result.data || []) as SharedOccupancySlot[]).map((slot) => ({
    ...slot,
    owner_label:
      slot.owner_name?.trim() || labelByOwnerId.get(slot.owner_id) || "Colega",
  }));
}
