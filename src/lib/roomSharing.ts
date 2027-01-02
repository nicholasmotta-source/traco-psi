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

/** Publica apenas horários presenciais (dia, hora e frequência — sem nenhum dado de paciente). */
export async function syncMyRoomOccupancy(
  userId: string,
  recurringSlots: RecurringSlot[]
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const presencialSlots = recurringSlots.filter(
    (s) => s.modality === "presencial"
  );

  await client.from("psico_room_occupancy").delete().eq("owner_id", userId);

  if (presencialSlots.length === 0) return;

  const rows = presencialSlots.map((s) => ({
    owner_id: userId,
    day_of_week: s.dayOfWeek,
    time: s.time,
    frequency: s.frequency,
  }));

  await client.from("psico_room_occupancy").insert(rows);
}

/** Busca apenas os blocos ocupados das colegas com convite aceito, identificando o nome/e-mail da colega. */
export async function listSharedRoomOccupancy(
  myUserId: string
): Promise<SharedOccupancySlot[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const [{ data, error }, shares] = await Promise.all([
    client
      .from("psico_room_occupancy")
      .select("id, owner_id, day_of_week, time, frequency")
      .neq("owner_id", myUserId),
    listRoomShares().catch(() => [] as RoomShare[]),
  ]);
  if (error) return [];

  const labelByOwnerId = new Map<string, string>();
  for (const s of shares) {
    if (s.status !== "aceito") continue;
    if (s.requester_id === myUserId && s.partner_id) {
      labelByOwnerId.set(s.partner_id, emailToDisplayName(s.partner_email));
    } else if (s.partner_id === myUserId && s.requester_id) {
      labelByOwnerId.set(s.requester_id, emailToDisplayName(s.requester_email));
    }
  }

  return ((data || []) as SharedOccupancySlot[]).map((slot) => ({
    ...slot,
    owner_label: labelByOwnerId.get(slot.owner_id) || "Colega",
  }));
}
