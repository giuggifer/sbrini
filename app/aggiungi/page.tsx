"use client";

import { useMapsLibrary } from "@vis.gl/react-google-maps";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useData } from "@/components/DataProvider";
import { useGooglePhotos } from "@/components/Photo";
import { MicIcon, Stars } from "@/components/ui";
import { useSpeech } from "@/components/useSpeech";
import { MILANO, MOODS, PRICES, TIPS, TIP_COLOR, TYPES, TYPE_COLORS, MOOD_COLOR, hasGoogle } from "@/lib/config";
import { nearbyPlaces, searchPlaces, type PlaceHit } from "@/lib/google";
import { parseDictation } from "@/lib/parse";
import { compressImage } from "@/lib/photos";
import { store } from "@/lib/store";
import type { Price, Status } from "@/lib/types";
import { ZONES, nearestZone } from "@/lib/zones";

type Mode = "voce" | "qui" | "cerca";

interface Form {
  name: string;
  place: PlaceHit | null;
  lat: number | null;
  lng: number | null;
  address: string | null;
  zone: string | null;
  price: Price | null;
  types: string[];
  moods: string[];
  rating: number | null;
  status: Status;
}

const EMPTY: Form = { name: "", place: null, lat: null, lng: null, address: null, zone: null, price: null, types: [], moods: [], rating: null, status: "tried" };

function toggle(list: string[], x: string) {
  return list.includes(x) ? list.filter((y) => y !== x) : [...list, x];
}

function usePlaces() {
  // Hooks order is fixed per build: hasGoogle never changes at runtime.
  return hasGoogle ? useMapsLibrary("places") : null; // eslint-disable-line react-hooks/rules-of-hooks
}

function GooglePhotoChoice({ placeId, value, onChange }: { placeId: string; value: number | null; onChange: (i: number | null) => void }) {
  const photos = useGooglePhotos(placeId);
  if (!photos) return <p className="muted small">Carico le foto di Google…</p>;
  if (photos.length === 0) return <p className="muted small">Google non ha foto di questo locale.</p>;
  return (
    <div className="chips" style={{ gap: 8 }}>
      {photos.map((p, i) => (
        <button key={p.url} type="button" aria-pressed={value === i} aria-label={`Foto ${i + 1}`} onClick={() => onChange(value === i ? null : i)} style={{ flex: "none", width: 84, height: 84, padding: 0, borderRadius: 14, overflow: "hidden", border: value === i ? "3px solid var(--pink)" : "2px solid var(--ink)", background: "none" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </button>
      ))}
    </div>
  );
}

export default function AddPage() {
  const router = useRouter();
  const editId = useSearchParams().get("modifica");
  const { views, byId, reload, position, locate, center } = useData();
  const lib = usePlaces();
  const editing = editId ? byId(editId) : undefined;

  const [mode, setMode] = useState<Mode>("voce");
  const [form, setForm] = useState<Form>(EMPTY);
  const [hits, setHits] = useState<PlaceHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [googlePhoto, setGooglePhoto] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  // Edit mode: start from the saved restaurant.
  useEffect(() => {
    if (!editing) return;
    setForm({
      name: editing.name,
      place: null,
      lat: editing.lat,
      lng: editing.lng,
      address: editing.address,
      zone: editing.zone,
      price: editing.price,
      types: editing.types,
      moods: editing.moods,
      rating: editing.mine?.rating ?? null,
      status: editing.mine?.status ?? "tried",
    });
    setGooglePhoto(editing.googlePhotoIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const choose = (h: PlaceHit) =>
    setForm((f) => ({ ...f, place: h, name: h.name, lat: h.lat, lng: h.lng, address: h.address, zone: f.zone ?? h.zone, price: f.price ?? h.price }));

  const runSearch = async (q: string, auto = false) => {
    if (!lib || !q.trim()) return;
    setSearching(true);
    try {
      const res = await searchPlaces(lib, q.includes("Milano") ? q : `${q} Milano`, position ?? center);
      setHits(res);
      if (auto && res[0]) choose(res[0]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSearching(false);
    }
  };

  const speech = useSpeech((text) => {
    const p = parseDictation(text);
    setForm((f) => ({
      ...f,
      name: p.name || f.name,
      zone: p.zone ?? f.zone,
      price: p.price ?? f.price,
      types: p.types.length ? p.types : f.types,
      moods: p.moods.length ? p.moods : f.moods,
      rating: p.rating ?? f.rating,
      status: p.status ?? (p.rating != null ? "tried" : f.status),
    }));
    if (p.name) runSearch(`${p.name} ${p.zone ?? ""}`.trim(), true);
  });

  // Search as you type.
  useEffect(() => {
    if (mode !== "cerca" || !lib) return;
    const t = setTimeout(() => runSearch(query), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, mode, lib]);

  const findHere = async () => {
    setErr(null);
    const p = position ?? (await locate());
    if (!p) return setErr("Posizione non disponibile: controlla i permessi del browser.");
    if (!lib) {
      set({ lat: p.lat, lng: p.lng, zone: nearestZone(p) });
      return;
    }
    setSearching(true);
    try {
      setHits(await nearbyPlaces(lib, p));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (mode === "qui" && !editing) findHere();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const duplicate = useMemo(() => (form.place ? views.find((v) => v.googlePlaceId === form.place!.placeId && v.id !== editing?.id) : undefined), [form.place, views, editing]);

  const canSave = form.name.trim() && (form.lat != null || form.zone != null);

  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      let lat = form.lat;
      let lng = form.lng;
      if (lat == null || lng == null) {
        const z = ZONES.find((x) => x.name === form.zone) ?? { lat: MILANO.lat, lng: MILANO.lng };
        lat = z.lat;
        lng = z.lng;
      }
      let photoUrl: string | null | undefined = undefined;
      if (photo) {
        const blob = await compressImage(photo, store.mode === "local" ? 800 : 1600, store.mode === "local" ? 0.7 : 0.82);
        photoUrl = await store.uploadPhoto(blob);
      }
      const data = {
        name: form.name.trim(),
        address: form.address,
        lat,
        lng,
        coordsUpdatedAt: form.place ? new Date().toISOString() : editing?.coordsUpdatedAt ?? null,
        zone: form.zone ?? nearestZone({ lat, lng }),
        googlePlaceId: form.place?.placeId ?? editing?.googlePlaceId ?? null,
        price: form.price,
        types: form.types,
        moods: form.moods,
        photoUrl: photoUrl !== undefined ? photoUrl : editing?.photoUrl ?? null,
        googlePhotoIndex: photoUrl ? null : googlePhoto,
      };
      let id: string;
      if (duplicate) id = duplicate.id;
      else if (editing) {
        await store.updateRestaurant(editing.id, data);
        id = editing.id;
      } else id = (await store.addRestaurant(data)).id;
      await store.saveEntry(id, { status: form.status, rating: form.status === "tried" ? form.rating : null });
      await reload();
      router.replace(`/r/${id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!editing || !confirm(`Eliminare ${editing.name} per tutti? Non si può annullare.`)) return;
    setBusy(true);
    try {
      await store.deleteRestaurant(editing.id);
      await reload();
      router.replace("/lista");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const placeId = form.place?.placeId ?? editing?.googlePlaceId ?? null;

  return (
    <main className="page" style={{ paddingBottom: 120 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900, letterSpacing: "-0.035em" }}>{editing ? "Modifica" : "Nuovo ristorante"}</h1>
        <Link href={editing ? `/r/${editing.id}` : "/"} className="iconbtn" aria-label="Chiudi">
          ✕
        </Link>
      </div>

      {!editing && (
        <div className="seg" role="tablist" aria-label="Come aggiungere">
          {(
            [
              ["voce", "A voce"],
              ["qui", "↗ Sono qui"],
              ["cerca", "⌕ Cerca"],
            ] as [Mode, string][]
          ).map(([m, label]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? "on" : ""} onClick={() => { setMode(m); setHits(null); }}>
              {label}
            </button>
          ))}
        </div>
      )}

      {!editing && mode === "voce" && (
        <div style={{ marginTop: 18, padding: 16, borderRadius: 24, background: "var(--yellow)", border: "2px solid var(--ink)", display: "flex", gap: 14, alignItems: "center", transform: "rotate(-1deg)" }}>
          <button
            type="button"
            aria-label={speech.listening ? "Ferma" : "Parla"}
            disabled={!speech.supported}
            onClick={speech.listening ? speech.stop : speech.start}
            style={{ flex: "none", width: 64, height: 64, borderRadius: "50%", border: 0, background: speech.listening ? "var(--pink)" : "var(--ink)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 6px rgba(17,17,17,0.15)" }}
          >
            <MicIcon size={30} color={speech.listening ? "#111" : "#FFFCF5"} fill="#FFB3C1" />
          </button>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.35 }}>
            {!speech.supported
              ? "Questo browser non supporta la dettatura: usa il microfono della tastiera nel campo Nome qui sotto."
              : speech.text
                ? `«${speech.text}»`
                : speech.listening
                  ? "Ti ascolto…"
                  : "Tocca e di’ per esempio: «La Rana Blu sui Navigli, pesce, sui 60 euro, romantico, le do 5 stelle»"}
          </p>
        </div>
      )}
      {speech.error && <div className="error" style={{ marginTop: 8 }}>{speech.error}</div>}

      {!editing && mode === "cerca" && (
        <input className="input" style={{ marginTop: 16 }} type="search" autoFocus placeholder={hasGoogle ? "Nome del ristorante" : "Nome del ristorante"} value={query} onChange={(e) => { setQuery(e.target.value); if (!hasGoogle) set({ name: e.target.value }); }} />
      )}

      {!editing && mode === "qui" && !hasGoogle && (
        <div className="notice" style={{ marginTop: 16 }}>
          {form.lat != null ? `Posizione presa: zona ${form.zone}. Scrivi il nome qui sotto.` : "Prendo la tua posizione…"}
        </div>
      )}

      {hasGoogle && hits && (
        <div style={{ marginTop: 14 }}>
          <div className="label" style={{ marginBottom: 6 }}>{searching ? "Cerco…" : hits.length ? "È uno di questi?" : "Nessun locale trovato"}</div>
          <div className="list">
            {hits.map((h) => (
              <button key={h.placeId} type="button" onClick={() => choose(h)} className="card" style={{ textAlign: "left", padding: "10px 14px", borderRadius: 16, background: form.place?.placeId === h.placeId ? "var(--mint)" : "var(--paper)", display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontWeight: 800 }}>{h.name}</span>
                  <span className="muted small" style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.address}</span>
                </span>
                {form.place?.placeId === h.placeId && <span aria-hidden="true" style={{ fontWeight: 900 }}>✓</span>}
              </button>
            ))}
          </div>
          {hits.length > 0 && <div className="muted small" style={{ marginTop: 6 }}>Risultati da Google</div>}
        </div>
      )}
      {!hasGoogle && !editing && (
        <p className="muted small" style={{ marginTop: 10 }}>Ricerca dei locali non attiva: manca la chiave Google. Il ristorante va sulla mappa dalla tua posizione o dal centro della zona.</p>
      )}

      {duplicate && (
        <div className="notice" style={{ marginTop: 14 }}>
          {duplicate.name} è già su Sbrini: salvando aggiorni solo il tuo voto. <Link href={`/r/${duplicate.id}`} style={{ textDecoration: "underline" }}>Apri la scheda</Link>
        </div>
      )}

      <div className="label" style={{ margin: "20px 0 8px" }}>{mode === "voce" && !editing ? "Ho capito così · tocca per correggere" : "Dettagli"}</div>
      <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16 }}>
        <label className="field">
          <span className="label">Nome</span>
          <input className="input" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Come si chiama?" />
        </label>

        <div className="field">
          <span className="label">Zona</span>
          <select className="input" value={form.zone ?? ""} onChange={(e) => set({ zone: e.target.value || null })}>
            <option value="">Scegli…</option>
            {ZONES.map((z) => (
              <option key={z.name} value={z.name}>
                {z.name}
              </option>
            ))}
          </select>
          {!hasGoogle && (
            <button type="button" className="pill dashed" style={{ alignSelf: "flex-start" }} onClick={findHere}>
              ↗ {form.lat != null ? "Posizione presa · aggiorna" : "Usa la mia posizione"}
            </button>
          )}
        </div>

        <div className="field">
          <span className="label">Tipo</span>
          <div className="tags" style={{ gap: 8 }}>
            {TYPES.map((t) => (
              <button key={t} type="button" aria-pressed={form.types.includes(t)} className="pill" onClick={() => set({ types: toggle(form.types, t) })} style={form.types.includes(t) ? { background: TYPE_COLORS[t] } : undefined}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="label">Prezzo a persona</span>
          <div className="tags" style={{ gap: 8 }}>
            {PRICES.map((p) => (
              <button key={p.value} type="button" aria-pressed={form.price === p.value} className={"pill" + (form.price === p.value ? " on" : "")} onClick={() => set({ price: form.price === p.value ? null : (p.value as Price) })}>
                {p.label} <span style={{ fontWeight: 400 }}>{p.range}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="label">Atmosfera</span>
          <div className="tags" style={{ gap: 8 }}>
            {MOODS.map((m) => (
              <button key={m} type="button" aria-pressed={form.moods.includes(m)} className="pill" onClick={() => set({ moods: toggle(form.moods, m) })} style={form.moods.includes(m) ? { background: MOOD_COLOR } : undefined}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="label">Tips</span>
          <div className="tags" style={{ gap: 8 }}>
            {TIPS.map((m) => (
              <button key={m} type="button" aria-pressed={form.moods.includes(m)} className="pill" onClick={() => set({ moods: toggle(form.moods, m) })} style={form.moods.includes(m) ? { background: TIP_COLOR } : undefined}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="label">Stato</span>
          <div className="seg">
            <button type="button" className={form.status === "tried" ? "on" : ""} onClick={() => set({ status: "tried" })}>
              ✓ Provato
            </button>
            <button type="button" className={form.status === "to_try" ? "on" : ""} onClick={() => set({ status: "to_try", rating: null })}>
              ♥ Da provare
            </button>
          </div>
        </div>

        {form.status === "tried" && (
          <div className="field">
            <span className="label">Il tuo voto</span>
            <Stars value={form.rating} onChange={(v) => set({ rating: v })} />
          </div>
        )}

        <div className="field">
          <span className="label">Foto</span>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button type="button" className="pill dashed" onClick={() => fileRef.current?.click()}>
              {photo ? "✓ Foto scelta · cambia" : "+ Foto dal telefono"}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { setPhoto(e.target.files?.[0] ?? null); setGooglePhoto(null); }} />
          </div>
          {hasGoogle && placeId && !photo && (
            <>
              <span className="muted small">Oppure scegli una foto da Google:</span>
              <GooglePhotoChoice placeId={placeId} value={googlePhoto} onChange={setGooglePhoto} />
            </>
          )}
        </div>
      </div>

      {err && <div className="error" style={{ marginTop: 12 }}>{err}</div>}

      {editing && (
        <button type="button" className="btn block" style={{ marginTop: 20, color: "#b00020", borderColor: "#b00020" }} onClick={remove} disabled={busy}>
          Elimina ristorante
        </button>
      )}

      <div className="bottombar">
        <button type="button" className="btn primary block" disabled={!canSave || busy} onClick={save}>
          {busy ? "Salvo…" : editing ? "Salva modifiche →" : duplicate ? "Salva il mio voto →" : "Salva ristorante →"}
        </button>
      </div>
    </main>
  );
}
