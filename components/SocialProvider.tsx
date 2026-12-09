"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { hasCloud } from "@/lib/config";
import { listMyMessages, listProfiles, markRead as markReadApi, sendMessage, subscribeMessages, type Message, type Profile } from "@/lib/social";
import { useData } from "./DataProvider";

export interface Conversation {
  with: Profile;
  last: Message | null;
  unread: number;
}

interface SocialState {
  enabled: boolean;
  profiles: Profile[];
  profileById: (id: string) => Profile | undefined;
  me: Profile | undefined;
  messages: Message[];
  unread: number;
  conversations: Conversation[];
  thread: (otherId: string) => Message[];
  send: (to: string, body: string) => Promise<void>;
  markRead: (from: string) => Promise<void>;
  reloadProfiles: () => Promise<void>;
}

const Ctx = createContext<SocialState | null>(null);

export function useSocial(): SocialState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSocial outside SocialProvider");
  return v;
}

export function SocialProvider({ children }: { children: ReactNode }) {
  const { user } = useData();
  const enabled = hasCloud && !!user;
  const meId = user?.id ?? null;
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);

  const reloadProfiles = useCallback(async () => {
    if (!enabled) return;
    setProfiles(await listProfiles().catch(() => []));
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    reloadProfiles();
    listMyMessages().then(setMessages).catch(() => {});
    return subscribeMessages((m) =>
      setMessages((list) => {
        const i = list.findIndex((x) => x.id === m.id);
        if (i >= 0) {
          const copy = [...list];
          copy[i] = m;
          return copy;
        }
        return [...list, m];
      }),
    );
  }, [enabled, reloadProfiles]);

  // Back from the background: catch up on anything missed while offline.
  useEffect(() => {
    if (!enabled) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") listMyMessages().then(setMessages).catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [enabled]);

  const profileById = useCallback((id: string) => profiles.find((p) => p.id === id), [profiles]);

  const conversations = useMemo(() => {
    if (!meId) return [];
    const byOther = new Map<string, { last: Message; unread: number }>();
    for (const m of messages) {
      const other = m.senderId === meId ? m.recipientId : m.senderId;
      const cur = byOther.get(other) ?? { last: m, unread: 0 };
      cur.last = m;
      if (m.recipientId === meId && !m.readAt) cur.unread += 1;
      byOther.set(other, cur);
    }
    return profiles
      .filter((p) => p.id !== meId)
      .map((p) => ({ with: p, last: byOther.get(p.id)?.last ?? null, unread: byOther.get(p.id)?.unread ?? 0 }))
      .sort((a, b) => (b.last?.createdAt ?? "").localeCompare(a.last?.createdAt ?? "") || a.with.name.localeCompare(b.with.name, "it"));
  }, [messages, profiles, meId]);

  const unread = useMemo(() => messages.filter((m) => m.recipientId === meId && !m.readAt).length, [messages, meId]);

  const thread = useCallback(
    (otherId: string) => messages.filter((m) => (m.senderId === meId && m.recipientId === otherId) || (m.senderId === otherId && m.recipientId === meId)),
    [messages, meId],
  );

  const send = useCallback(async (to: string, body: string) => {
    const m = await sendMessage(to, body);
    setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
  }, []);

  const markRead = useCallback(
    async (from: string) => {
      if (!meId || !messages.some((m) => m.senderId === from && m.recipientId === meId && !m.readAt)) return;
      const now = new Date().toISOString();
      setMessages((list) => list.map((m) => (m.senderId === from && m.recipientId === meId && !m.readAt ? { ...m, readAt: now } : m)));
      await markReadApi(from).catch(() => {});
    },
    [meId, messages],
  );

  const value: SocialState = {
    enabled,
    profiles,
    profileById,
    me: meId ? profileById(meId) : undefined,
    messages,
    unread,
    conversations,
    thread,
    send,
    markRead,
    reloadProfiles,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
