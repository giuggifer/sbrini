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

/* Bottom bar icons: rounded strokes, filled when the tab is active. */
function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function MapIcon({ on }: { on: boolean }) {
  return (
    <Icon>
      <path d="M12 21.5s-6.5-6.1-6.5-11.2A6.5 6.5 0 0 1 18.5 10.3c0 5.1-6.5 11.2-6.5 11.2z" fill={on ? "currentColor" : "none"} />
      <circle cx="12" cy="10.3" r="2.4" fill={on ? "var(--paper)" : "none"} stroke={on ? "var(--paper)" : "currentColor"} />
    </Icon>
  );
}

function ListIcon({ on }: { on: boolean }) {
  return (
    <Icon>
      <rect x="3.5" y="3.8" width="17" height="3.6" rx="1.8" fill={on ? "currentColor" : "none"} />
      <rect x="3.5" y="10.2" width="17" height="3.6" rx="1.8" />
      <rect x="3.5" y="16.6" width="11" height="3.6" rx="1.8" />
    </Icon>
  );
}

function HeartIcon({ on }: { on: boolean }) {
  return (
    <Icon>
      <path d="M12 20.3s-7.8-4.6-7.8-10.3A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.8 2.6c0 5.7-7.8 10.3-7.8 10.3z" fill={on ? "#F2133C" : "none"} stroke={on ? "#F2133C" : "currentColor"} />
    </Icon>
  );
}

function StarIcon({ on }: { on: boolean }) {
  return (
    <Icon>
      <path d="M12 3.6l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.3 7 19l1-5.6-4.1-3.9 5.6-.7z" fill={on ? "currentColor" : "none"} />
    </Icon>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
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
  const map = path === "/";
  const list = is("/lista");
  const totry = is("/lista", "provare");
  const mine = is("/lista", "miei");
  return (
    <nav className="tabbar" aria-label="Sezioni">
      <Link href="/" className={map ? "on" : ""} aria-current={map ? "page" : undefined}>
        <MapIcon on={map} />
        Mappa
      </Link>
      <Link href="/lista" className={list ? "on" : ""} aria-current={list ? "page" : undefined}>
        <ListIcon on={list} />
        Lista
      </Link>
      <Link href="/aggiungi" className="add" aria-label="Aggiungi ristorante">
        <PlusIcon />
      </Link>
      <Link href="/lista?vista=provare" className={totry ? "on" : ""} aria-current={totry ? "page" : undefined}>
        <HeartIcon on={totry} />
        Da provare
      </Link>
      <Link href="/lista?vista=miei" className={mine ? "on" : ""} aria-current={mine ? "page" : undefined}>
        <StarIcon on={mine} />
        I miei
      </Link>
    </nav>
  );
}
