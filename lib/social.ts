import type { RealtimeChannel } from "@supabase/supabase-js";
import { hasCloud } from "./config";
import { supabase } from "./store/cloud";

export interface Profile {
  id: string;
  name: string;
  bio: string | null;
  photos: string[];
  tags: string[];
}

export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

interface MessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export const MAX_PROFILE_PHOTOS = 5;

const toMessage = (r: MessageRow): Message => ({
  id: r.id,
  senderId: r.sender_id,
  recipientId: r.recipient_id,
  body: r.body,
  createdAt: r.created_at,
  readAt: r.read_at,
});

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

async function myId(): Promise<string> {
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Accedi per continuare");
  return id;
}

export async function listProfiles(): Promise<Profile[]> {
  if (!hasCloud) return [];
  const rows = check(await supabase().from("profiles").select("id, name, bio, photos, tags").order("name")) as Profile[];
  return rows.map((r) => ({ ...r, photos: r.photos ?? [], tags: r.tags ?? [] }));
}

export async function updateMyProfile(patch: Partial<Omit<Profile, "id">>): Promise<void> {
  const id = await myId();
  if (patch.photos && patch.photos.length > MAX_PROFILE_PHOTOS) throw new Error(`Al massimo ${MAX_PROFILE_PHOTOS} foto`);
  check(await supabase().from("profiles").update(patch).eq("id", id));
}

/** Removes a photo this person uploaded from storage (best effort). */
export async function deleteStoredPhoto(url: string): Promise<void> {
  const marker = "/storage/v1/object/public/photos/";
  const i = url.indexOf(marker);
  if (i < 0) return;
  await supabase().storage.from("photos").remove([decodeURIComponent(url.slice(i + marker.length))]);
}

/** All messages I sent or received, oldest first. */
export async function listMyMessages(): Promise<Message[]> {
  if (!hasCloud) return [];
  const rows = check(await supabase().from("messages").select("*").order("created_at", { ascending: true }).limit(2000)) as MessageRow[];
  return rows.map(toMessage);
}

export async function sendMessage(to: string, body: string): Promise<Message> {
  const text = body.trim();
  if (!text) throw new Error("Messaggio vuoto");
  const row = check(await supabase().from("messages").insert({ recipient_id: to, body: text }).select().single()) as MessageRow;
  return toMessage(row);
}

export async function markRead(from: string): Promise<void> {
  const me = await myId();
  check(
    await supabase()
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("sender_id", from)
      .eq("recipient_id", me)
      .is("read_at", null),
  );
}

/** Live updates for my messages. Row security limits events to my own conversations. */
export function subscribeMessages(onChange: (m: Message, kind: "INSERT" | "UPDATE") => void): () => void {
  if (!hasCloud) return () => {};
  const channel: RealtimeChannel = supabase()
    .channel("messages-" + Math.random().toString(36).slice(2))
    .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, (payload) => {
      if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") onChange(toMessage(payload.new as MessageRow), payload.eventType);
    })
    .subscribe();
  return () => {
    supabase().removeChannel(channel);
  };
}
