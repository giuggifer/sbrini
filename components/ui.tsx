"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { SbIcon, type IconName } from "./icons";
import { useSocial } from "./SocialProvider";
import { MOOD_COLOR, PRICES, TIPS, TIP_COLOR, TYPE_COLORS } from "@/lib/config";
import type { Price } from "@/lib/types";

export function priceLabel(p: Price | null): string {
  return p ? PRICES[p - 1].label : "";
}

export function TypeTag({ name }: { name: string }) {
  return (
    <span className="tag" style={{ background: TYPE_COLORS[name] ?? "var(--sand)" }}>
      {name}
    </span>
  );
}

export function MoodTag({ name }: { name: string }) {
  return (
    <span className="tag" style={{ background: (TIPS as readonly string[]).includes(name) ? TIP_COLOR : MOOD_COLOR }}>
      {name}
    </span>
  );
}

export function colorFor(types: string[]): string {
  return TYPE_COLORS[types[0]] ?? "#FFB23E";
}

export function Stars({
  value,
  onChange,
  color = "var(--purple)",
  off = "rgba(17,17,17,0.18)",
  size = 30,
}: {
  value: number | null;
  onChange?: (v: number) => void;
  color?: string;
  off?: string;
  size?: number;
}) {
  return (
    <div className="stars" role={onChange ? "radiogroup" : "img"} aria-label={`${value ?? 0} stelle su 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} stelle`}
            onClick={() => onChange(n)}
            style={{ color: value != null && n <= value ? color : off, fontSize: size, width: size + 6 }}
          >
            ★
          </button>
        ) : (
          <span key={n} aria-hidden="true" style={{ color: value != null && n <= value ? color : off, fontSize: size }}>
            ★
          </span>
        ),
      )}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function MicIcon({ color = "#111", size = 22, fill = "#FFFCF5" }: { color?: string; size?: number; fill?: string }) {
  return <SbIcon name="mic" size={size} stroke={color} fill={fill} />;
}

function TabIcon({ name, on }: { name: IconName; on: boolean }) {
  return <SbIcon name={name} size={27} stroke={on ? "var(--ink)" : "#8A857C"} fillOpacity={on ? 1 : 0.45} />;
}

export function TabBar() {
  const path = usePathname();
  const params = useSearchParams();
  const vista = params.get("vista");
  const is = (p: string, v?: string) => path === p && (v === undefined ? !vista : vista === v);
  const map = path === "/";
  const list = is("/lista");
  const totry = is("/lista", "provare");
  const chat = path.startsWith("/chat");
  const { unread } = useSocial();
  return (
    <nav className="tabbar" aria-label="Sezioni">
      <Link href="/" className={map ? "on" : ""} aria-current={map ? "page" : undefined}>
        <TabIcon name="pin" on={map} />
        Mappa
      </Link>
      <Link href="/lista" className={list ? "on" : ""} aria-current={list ? "page" : undefined}>
        <TabIcon name="list" on={list} />
        Lista
      </Link>
      <Link href="/aggiungi" className="add" aria-label="Aggiungi ristorante">
        <PlusIcon />
      </Link>
      <Link href="/lista?vista=provare" className={totry ? "on" : ""} aria-current={totry ? "page" : undefined}>
        <TabIcon name="heart" on={totry} />
        Da provare
      </Link>
      <Link href="/chat" className={chat ? "on" : ""} aria-current={chat ? "page" : undefined} aria-label={unread ? `Chat, ${unread} non letti` : undefined} style={{ position: "relative" }}>
        <TabIcon name="chat" on={chat} />
        Chat
        {unread > 0 && (
          <span aria-hidden="true" style={{ position: "absolute", top: -4, right: 8, minWidth: 20, height: 20, padding: "0 5px", borderRadius: 999, background: "#F2133C", color: "var(--paper)", border: "2px solid var(--ground)", fontSize: 11, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
    </nav>
  );
}
