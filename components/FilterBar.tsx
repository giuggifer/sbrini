"use client";

import { useMemo, useState } from "react";
import { MOODS, PRICES, TIPS, TYPES } from "@/lib/config";
import { ZONES } from "@/lib/zones";
import { useData } from "./DataProvider";

type SheetKind = "zona" | "prezzo" | "tipo" | "atmosfera" | null;

function toggle<T>(list: T[], x: T): T[] {
  return list.includes(x) ? list.filter((y) => y !== x) : [...list, x];
}

export function FilterBar() {
  const { filters: f, setFilters, locate, position, views } = useData();
  const [open, setOpen] = useState<SheetKind>(null);
  const [locError, setLocError] = useState(false);

  // Zones in use first, then the rest.
  const zones = useMemo(() => {
    const used = new Set(views.map((v) => v.zone).filter(Boolean) as string[]);
    const all = ZONES.map((z) => z.name);
    return [...all.filter((z) => used.has(z)), ...all.filter((z) => !used.has(z))];
  }, [views]);

  const chip = (label: string, on: boolean, onClick: () => void) => (
    <button type="button" className={"pill" + (on ? " on" : "")} onClick={onClick} aria-pressed={on}>
      {label}
    </button>
  );

  return (
    <>
      <div className="chips">
        {chip("↗ Vicino a me", f.nearMe, async () => {
          if (f.nearMe) return setFilters({ ...f, nearMe: false });
          const p = position ?? (await locate());
          setLocError(!p);
          if (p) setFilters({ ...f, nearMe: true });
        })}
        {chip(f.zone ? f.zone : "Zona ⌄", !!f.zone, () => setOpen("zona"))}
        {chip(f.prices.length ? f.prices.map((p) => PRICES[p - 1].label).join(" ") : "€ ⌄", f.prices.length > 0, () => setOpen("prezzo"))}
        {chip(f.types.length ? f.types.join(", ") : "Tipo ⌄", f.types.length > 0, () => setOpen("tipo"))}
        {chip(f.moods.length ? f.moods.join(", ") : "Atmosfera e tips ⌄", f.moods.length > 0, () => setOpen("atmosfera"))}
      </div>
      {locError && <div className="error" style={{ marginTop: 6 }}>Posizione non disponibile: controlla i permessi del browser.</div>}

      {open && (
        <>
          <div className="sheet-backdrop" onClick={() => setOpen(null)} />
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Filtri">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 className="h2" style={{ textTransform: "capitalize" }}>
                {open === "atmosfera" ? "Atmosfera e tips" : open}
              </h2>
              <button type="button" className="iconbtn" aria-label="Chiudi" onClick={() => setOpen(null)}>
                ✕
              </button>
            </div>
            <div className="tags" style={{ gap: 8 }}>
              {open === "zona" &&
                zones.map((z) => (
                  <button key={z} type="button" className={"pill" + (f.zone === z ? " on" : "")} onClick={() => setFilters({ ...f, zone: f.zone === z ? null : z })}>
                    {z}
                  </button>
                ))}
              {open === "prezzo" &&
                PRICES.map((p) => (
                  <button key={p.value} type="button" className={"pill" + (f.prices.includes(p.value) ? " on" : "")} onClick={() => setFilters({ ...f, prices: toggle(f.prices, p.value) })}>
                    {p.label} <span style={{ fontWeight: 400 }}>{p.range}</span>
                  </button>
                ))}
              {open === "tipo" &&
                TYPES.map((t) => (
                  <button key={t} type="button" className={"pill" + (f.types.includes(t) ? " on" : "")} onClick={() => setFilters({ ...f, types: toggle(f.types, t) })}>
                    {t}
                  </button>
                ))}
              {open === "atmosfera" &&
                MOODS.map((m) => (
                  <button key={m} type="button" className={"pill" + (f.moods.includes(m) ? " on" : "")} onClick={() => setFilters({ ...f, moods: toggle(f.moods, m) })}>
                    {m}
                  </button>
                ))}
              {open === "atmosfera" && (
                <div className="label" style={{ width: "100%", margin: "10px 0 2px" }}>
                  Tips
                </div>
              )}
              {open === "atmosfera" &&
                TIPS.map((m) => (
                  <button key={m} type="button" className={"pill" + (f.moods.includes(m) ? " on" : "")} onClick={() => setFilters({ ...f, moods: toggle(f.moods, m) })}>
                    {m}
                  </button>
                ))}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1 }}
                onClick={() => {
                  const cleared = { ...f };
                  if (open === "zona") cleared.zone = null;
                  if (open === "prezzo") cleared.prices = [];
                  if (open === "tipo") cleared.types = [];
                  if (open === "atmosfera") cleared.moods = [];
                  setFilters(cleared);
                }}
              >
                Azzera
              </button>
              <button type="button" className="btn primary" style={{ flex: 2 }} onClick={() => setOpen(null)}>
                Fatto
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
