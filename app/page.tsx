"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import { FilterBar } from "@/components/FilterBar";
import { Logo } from "@/components/Logo";
import { MapView } from "@/components/maps/MapView";
import { Cover } from "@/components/Photo";
import { MicIcon, MoodTag, TabBar, TypeTag, priceLabel } from "@/components/ui";
import { useSpeech } from "@/components/useSpeech";
import { applyFilters } from "@/lib/filters";
import { formatDistance } from "@/lib/geo";
import { formatScore } from "@/lib/score";

export default function MapPage() {
  const { views, filters, setFilters, center, position, user } = useData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lng: number; n: number } | null>(null);
  const shown = useMemo(() => applyFilters(views, filters), [views, filters]);
  const selected = shown.find((v) => v.id === selectedId) ?? null;
  const speech = useSpeech((t) => setFilters({ ...filters, q: t }));

  return (
    <div style={{ position: "fixed", inset: 0, maxWidth: 520, margin: "0 auto", background: "var(--sand)" }}>
      {/* Own stacking layer: pins never rise above the header or cards. */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0, isolation: "isolate" }}>
        <MapView views={shown} selectedId={selectedId} onSelect={setSelectedId} center={center} me={position} focus={focus} />
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 0, padding: "calc(14px + env(safe-area-inset-top)) 16px 0", display: "flex", flexDirection: "column", gap: 10, pointerEvents: "none", zIndex: 10 }}>
        {/* Frosted band behind search and filters, fading into the map. */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "0 0 -28px 0",
            zIndex: -1,
            background: "rgba(250,247,240,0.55)",
            backdropFilter: "blur(12px) saturate(0.9)",
            WebkitBackdropFilter: "blur(12px) saturate(0.9)",
            maskImage: "linear-gradient(to bottom, #000 calc(100% - 44px), transparent)",
            WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 44px), transparent)",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", pointerEvents: "auto" }}>
          <Logo size={32} />
          <Link href="/lista?vista=miei" aria-label="Il tuo profilo" style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--ink)", color: "var(--paper)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 800 }}>
            {(user?.name ?? "S").slice(0, 1).toUpperCase()}
          </Link>
        </div>
        <div style={{ display: "flex", gap: 8, pointerEvents: "auto" }}>
          <label style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, height: 50, padding: "0 18px", borderRadius: 999, background: "var(--paper)", border: "2px solid var(--ink)" }}>
            <span aria-hidden="true" style={{ fontSize: 22, fontWeight: 600 }}>
              ⌕
            </span>
            <input
              type="search"
              aria-label="Cerca"
              placeholder={speech.listening ? "Ti ascolto…" : "Ristorante, zona o tipo"}
              value={speech.listening ? speech.text : filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              style={{ flex: 1, minWidth: 0, border: 0, outline: 0, fontSize: 16, background: "transparent" }}
            />
          </label>
          {speech.supported && (
            <button
              type="button"
              aria-label={speech.listening ? "Ferma dettatura" : "Cerca a voce"}
              onClick={speech.listening ? speech.stop : speech.start}
              style={{ width: 50, height: 50, borderRadius: "50%", background: speech.listening ? "var(--ink)" : "#F2133C", border: "2px solid var(--ink)", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}
            >
              <MicIcon color={speech.listening ? "#F2133C" : "#111"} />
            </button>
          )}
        </div>
        <div style={{ pointerEvents: "auto", ["--bleed" as string]: "16px" }}>
          <FilterBar />
        </div>
      </div>

      <button
        type="button"
        className="iconbtn"
        aria-label="Centra sulla mia posizione"
        onClick={() => position && setFocus({ ...position, n: Date.now() })}
        style={{ position: "absolute", zIndex: 5, right: 16, bottom: selected ? 250 : 104, display: position ? "inline-flex" : "none" }}
      >
        ↗
      </button>

      {views.length === 0 && (
        <div className="card pop" style={{ position: "absolute", zIndex: 5, left: 14, right: 14, bottom: 104, padding: 16 }}>
          <div className="h2">La tua mappa è vuota</div>
          <p style={{ margin: "6px 0 12px", lineHeight: 1.4 }}>Aggiungi il primo ristorante: a voce, dal posto in cui sei o cercandolo per nome.</p>
          <Link href="/aggiungi" className="btn primary block">
            + Aggiungi un ristorante
          </Link>
        </div>
      )}

      {views.length > 0 && shown.length === 0 && (
        <div className="card" style={{ position: "absolute", zIndex: 5, left: 14, right: 14, bottom: 104, padding: 14, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ flex: 1 }}>Nessun ristorante con questi filtri.</span>
          <button type="button" className="pill on" onClick={() => setFilters({ q: "", zone: null, prices: [], types: [], moods: [], nearMe: false })}>
            Azzera
          </button>
        </div>
      )}

      {selected && (
        <Link href={`/r/${selected.id}`} className="card pop" style={{ position: "absolute", zIndex: 5, left: 14, right: 14, bottom: 102, display: "flex", gap: 14, padding: 12, borderRadius: 26 }}>
          <Cover r={selected} size={96} radius={18} google />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.05 }}>{selected.name}</div>
            <div className="tags" style={{ gap: 5 }}>
              {selected.types.slice(0, 2).map((t) => (
                <TypeTag key={t} name={t} />
              ))}
              {selected.moods.slice(0, 1).map((m) => (
                <MoodTag key={m} name={m} />
              ))}
              {selected.price && <span className="tag">{priceLabel(selected.price)}</span>}
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, fontSize: 13, color: "var(--muted)", flexWrap: "wrap" }}>
              <span style={{ fontSize: 19, fontWeight: 800, color: "var(--ink)" }}>
                <span className="dot">★</span> {formatScore(selected.score)}
              </span>
              <span>
                {selected.votes} {selected.votes === 1 ? "voto" : "voti"}
                {selected.zone ? ` · ${selected.zone}` : ""}
                {selected.distanceM != null ? ` · ${formatDistance(selected.distanceM)}` : ""}
              </span>
            </div>
          </div>
        </Link>
      )}

      <TabBar />
    </div>
  );
}
