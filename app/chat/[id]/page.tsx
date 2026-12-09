"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { useData } from "@/components/DataProvider";
import { useSocial } from "@/components/SocialProvider";

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Oggi";
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Ieri";
  return d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
}

export default function ThreadPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useData();
  const { profileById, thread, send, markRead } = useSocial();
  const other = profileById(id);
  const msgs = thread(id);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    markRead(id);
  }, [id, msgs.length, markRead]);

  useLayoutEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs.length]);

  const submit = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setErr(null);
    try {
      await send(id, body);
      setText("");
      box.current?.focus();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  let lastDay = "";
  return (
    <main style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <header style={{ position: "sticky", top: 0, zIndex: 10, display: "flex", alignItems: "center", gap: 12, padding: "calc(12px + env(safe-area-inset-top)) 16px 12px", background: "rgba(250,247,240,0.92)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderBottom: "1px solid var(--line)" }}>
        <button type="button" className="iconbtn" aria-label="Indietro" onClick={() => (history.length > 1 ? router.back() : router.push("/chat"))}>
          ←
        </button>
        <Link href={`/u/${id}`} style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <Avatar profile={other} size={40} />
          <span style={{ fontSize: 19, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{other?.name ?? "…"}</span>
        </Link>
      </header>

      <div style={{ flex: 1, padding: "16px 14px 110px", display: "flex", flexDirection: "column", gap: 6 }}>
        {msgs.length === 0 && (
          <p className="muted" style={{ textAlign: "center", marginTop: 40 }}>
            Scrivi il primo messaggio a {other?.name ?? "questa persona"}.
          </p>
        )}
        {msgs.map((m, i) => {
          const mine = m.senderId === user?.id;
          const day = new Date(m.createdAt).toDateString();
          const showDay = day !== lastDay;
          lastDay = day;
          const next = msgs[i + 1];
          const tail = !next || next.senderId !== m.senderId;
          return (
            <div key={m.id} style={{ display: "contents" }}>
              {showDay && (
                <div style={{ alignSelf: "center", margin: "10px 0 4px", padding: "3px 10px", borderRadius: 999, background: "var(--sand)", fontSize: 12, fontWeight: 600, color: "var(--muted)", textTransform: "capitalize" }}>
                  {dayLabel(m.createdAt)}
                </div>
              )}
              <div
                style={{
                  alignSelf: mine ? "flex-end" : "flex-start",
                  maxWidth: "80%",
                  padding: "9px 13px",
                  borderRadius: 20,
                  borderBottomRightRadius: mine && tail ? 6 : 20,
                  borderBottomLeftRadius: !mine && tail ? 6 : 20,
                  background: mine ? "var(--ink)" : "var(--paper)",
                  color: mine ? "var(--paper)" : "var(--ink)",
                  border: mine ? "2px solid var(--ink)" : "2px solid var(--ink)",
                  fontSize: 16,
                  lineHeight: 1.35,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  marginBottom: tail ? 6 : 0,
                }}
              >
                {m.body}
                <span style={{ display: "block", textAlign: "right", fontSize: 11, opacity: 0.65, marginTop: 2 }}>
                  {new Date(m.createdAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
                  {mine && (m.readAt ? " · letto" : "")}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <form
        className="bottombar"
        style={{ alignItems: "flex-end" }}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          ref={box}
          className="input"
          aria-label="Messaggio"
          placeholder="Scrivi un messaggio"
          value={text}
          rows={1}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              submit();
            }
          }}
          style={{ flex: 1, minHeight: 48, maxHeight: 140, borderRadius: 24, padding: "12px 16px", resize: "none" }}
        />
        <button type="submit" aria-label="Invia" disabled={busy || !text.trim()} style={{ flex: "none", width: 48, height: 48, borderRadius: "50%", border: "2px solid var(--ink)", background: "#F2133C", color: "var(--ink)", display: "flex", alignItems: "center", justifyContent: "center", opacity: busy || !text.trim() ? 0.5 : 1 }}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
          </svg>
        </button>
        {err && <div className="error" style={{ position: "absolute", left: 16, top: -24 }}>{err}</div>}
      </form>
    </main>
  );
}
