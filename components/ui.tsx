"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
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

function MapIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
      <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

export function MicIcon({ color = "#fff", size = 20 }: { color?: string; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

export function TabBar() {
  const path = usePathname();
  const params = useSearchParams();
  const vista = params.get("vista");
  const is = (p: string, v?: string) => path === p && (v === undefined ? !vista : vista === v);
  return (
    <nav className="tabbar" aria-label="Sezioni">
      <Link href="/" className={path === "/" ? "on" : ""}>
        <MapIcon />
        Mappa
      </Link>
      <Link href="/lista" className={is("/lista") ? "on" : ""}>
        <ListIcon />
        Lista
      </Link>
      <Link href="/aggiungi" className="add" aria-label="Aggiungi ristorante">
        +
      </Link>
      <Link href="/lista?vista=provare" className={is("/lista", "provare") ? "on" : ""}>
        <span aria-hidden="true" style={{ fontSize: 21, lineHeight: "22px" }}>
          ♥
        </span>
        Da provare
      </Link>
      <Link href="/lista?vista=miei" className={is("/lista", "miei") ? "on" : ""}>
        <span aria-hidden="true" style={{ fontSize: 21, lineHeight: "22px" }}>
          ★
        </span>
        I miei
      </Link>
    </nav>
  );
}
