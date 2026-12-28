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

/** Busca apenas os blocos ocupados das colegas com convite aceito. */
export async function listSharedRoomOccupancy(
  myUserId: string
): Promise<SharedOccupancySlot[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from("psico_room_occupancy")
    .select("id, owner_id, day_of_week, time, frequency")
    .neq("owner_id", myUserId);
  if (error) return [];
  return (data || []) as SharedOccupancySlot[];
}
