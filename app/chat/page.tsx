"use client";

import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { useData } from "@/components/DataProvider";
import { useSocial } from "@/components/SocialProvider";
import { TabBar } from "@/components/ui";
import { hasCloud } from "@/lib/config";
import { shortTime } from "@/lib/time";

export default function ChatListPage() {
  const { user } = useData();
  const { conversations, profiles } = useSocial();

  return (
    <main className="page">
      <h1 className="h1">
        Chat<span className="dot">.</span>
      </h1>
      <div className="muted" style={{ marginTop: 6, fontSize: 14 }}>
        Messaggi privati con gli amici di Sbrini
      </div>

      {!hasCloud ? (
        <p className="notice" style={{ marginTop: 16 }}>La chat funziona solo con l’archivio condiviso (Supabase).</p>
      ) : profiles.length === 0 ? (
        <p className="muted" style={{ marginTop: 20 }}>Carico…</p>
      ) : conversations.length === 0 ? (
        <p className="muted" style={{ marginTop: 20 }}>Per ora su Sbrini ci sei solo tu.</p>
      ) : (
        <div className="list" style={{ marginTop: 16 }}>
          {conversations.map((c) => {
            const mineLast = c.last?.senderId === user?.id;
            return (
              <Link key={c.with.id} href={`/chat/${c.with.id}`} className="card row" style={{ padding: 12 }}>
                <Avatar profile={c.with} size={52} />
                <div className="main">
                  <div className="name" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{c.with.name}</span>
                    {c.last && (
                      <span className="muted" style={{ fontSize: 12, fontWeight: 500, flex: "none" }}>
                        {shortTime(c.last.createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="sub" style={{ display: "flex", justifyContent: "space-between", gap: 8, color: c.unread ? "var(--ink)" : undefined, fontWeight: c.unread ? 600 : 400 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      {c.last ? (mineLast ? "Tu: " : "") + c.last.body : "Inizia a scrivere"}
                    </span>
                    {c.unread > 0 && (
                      <span aria-label={`${c.unread} non letti`} style={{ flex: "none", minWidth: 22, height: 22, padding: "0 6px", borderRadius: 999, background: "#F2133C", color: "var(--paper)", fontSize: 12, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                        {c.unread}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      <TabBar />
    </main>
  );
}
