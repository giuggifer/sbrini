"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { useData } from "@/components/DataProvider";
import { FilterBar } from "@/components/FilterBar";
import { Cover } from "@/components/Photo";
import { TabBar, colorFor, priceLabel } from "@/components/ui";
import { hasCloud, hasGoogle } from "@/lib/config";
import { applyFilters, sortViews, type Sort } from "@/lib/filters";
import { formatDistance } from "@/lib/geo";
import { formatScore } from "@/lib/score";
import { store } from "@/lib/store";

const SORTS: { id: Sort; label: string; caption: string }[] = [
  { id: "miei", label: "I miei voti", caption: "Ordinati per il tuo voto, preferiti in cima" },
  { id: "pop", label: "Popolarità", caption: "Ordinati per il voto di tutti, pesato sul numero di voti" },
  { id: "dist", label: "Distanza", caption: "Ordinati dal più vicino a te" },
];

export default function ListPage() {
  const vista = useSearchParams().get("vista");
  const { views, filters, sort, setSort, position, locate, user, reload } = useData();
  const router = useRouter();
  useEffect(() => {
    if (vista === "miei") router.replace("/profilo");
  }, [vista, router]);

  const effectiveSort: Sort = vista === "miei" ? "miei" : sort;
  const list = useMemo(() => {
    let base = views;
    if (vista === "provare") base = views.filter((v) => v.mine?.status === "to_try");
    if (vista === "miei") base = views.filter((v) => v.mine?.status === "tried" || v.mine?.favorite);
    return sortViews(applyFilters(base, filters), effectiveSort);
  }, [views, filters, effectiveSort, vista]);

  const title = vista === "provare" ? "Da provare" : vista === "miei" ? "I miei" : "Milano";
  const zones = [...new Set(list.map((v) => v.zone).filter(Boolean))];
  const subtitle = `${zones.length === 1 ? zones[0] + " · " : ""}${list.length} ${list.length === 1 ? "ristorante" : "ristoranti"}`;

  return (
    <main className="page">
      <h1 className="h1">
        {title}
        <span className="dot">.</span>
      </h1>
      <div className="muted" style={{ marginTop: 6, fontSize: 14 }}>
        {subtitle}
      </div>

      {vista !== "miei" && (
        <>
          <div className="seg" style={{ marginTop: 14 }} role="group" aria-label="Ordina">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={sort === s.id ? "on" : ""}
                aria-pressed={sort === s.id}
                onClick={async () => {
                  if (s.id === "dist" && !position) await locate();
                  setSort(s.id);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="muted small" style={{ margin: "8px 0 0" }}>
            {SORTS.find((s) => s.id === sort)!.caption}
            {sort === "dist" && !position ? " (posizione non disponibile)" : ""}
          </div>
        </>
      )}

      <div style={{ margin: "12px 0", ["--bleed" as string]: "20px" }}>
        <FilterBar />
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <div className="big" aria-hidden="true">
            {vista === "provare" ? "♥" : "★"}
          </div>
          <p>{views.length === 0 ? "Ancora nessun ristorante." : vista === "provare" ? "Niente da provare con questi filtri." : "Nessun ristorante con questi filtri."}</p>
          <Link href="/aggiungi" className="btn primary" style={{ display: "inline-flex" }}>
            + Aggiungi
          </Link>
        </div>
      ) : (
        <div className="list">
          {list.map((v, i) => {
            const totry = v.mine?.status === "to_try";
            const ranked = !totry && (effectiveSort !== "dist");
            return (
              <Link key={v.id} href={`/r/${v.id}`} className="card row" style={totry ? { borderStyle: "dashed" } : undefined}>
                <span className="rank" style={{ background: totry ? "var(--blush)" : colorFor(v.types) }} aria-hidden={!ranked}>
                  {ranked ? i + 1 : totry ? "♥" : "·"}
                </span>
                <Cover r={v} size={60} google />
                <div className="main">
                  <div className="name">{v.name}</div>
                  <div className="sub">
                    {[v.types[0], v.moods[0], priceLabel(v.price), effectiveSort === "dist" ? formatDistance(v.distanceM) : v.zone].filter(Boolean).join(" · ")}
                  </div>
                </div>
                {vista === "miei" ? (
                  <div className="score">
                    <span style={{ color: "var(--purple)" }}>★</span> {v.mine?.rating ?? "–"}
                    {v.mine?.favorite && <div style={{ fontSize: 13, color: "var(--pink)" }}>♥</div>}
                  </div>
                ) : totry && v.score == null ? (
                  <div style={{ fontSize: 13, fontWeight: 700 }}>Da provare</div>
                ) : (
                  <div className="score">
                    <div>
                      <span className="dot">★</span> {formatScore(v.score)}
                    </div>
                    <div className="muted" style={{ fontSize: 12, fontWeight: 400 }}>
                      {v.votes} {v.votes === 1 ? "voto" : "voti"}
                    </div>
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {vista === "miei" && (
        <div className="card" style={{ marginTop: 24, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontWeight: 800 }}>{user?.name}</div>
          <div className="muted small">
            {hasCloud ? `Archivio condiviso${user?.email ? ` · ${user.email}` : ""}` : "Modalità locale: i dati restano in questo browser."}
            {hasGoogle ? " · Mappa Google" : " · Mappa OpenStreetMap"}
          </div>
          {store.signOut && (
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await store.signOut!();
                await reload();
              }}
            >
              Esci
            </button>
          )}
        </div>
      )}

      <TabBar />
    </main>
  );
}
