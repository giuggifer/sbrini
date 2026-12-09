"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useData } from "@/components/DataProvider";
import { RestaurantRow } from "@/components/RestaurantRow";
import { useSocial } from "@/components/SocialProvider";
import { TabBar } from "@/components/ui";
import { MOODS, MOOD_COLOR, TYPES, TYPE_COLORS, hasCloud } from "@/lib/config";
import { compressImage } from "@/lib/photos";
import { MAX_PROFILE_PHOTOS, deleteStoredPhoto, updateMyProfile } from "@/lib/social";
import { store } from "@/lib/store";

const TASTES = [...TYPES, ...MOODS] as string[];

function toggle(list: string[], x: string) {
  return list.includes(x) ? list.filter((y) => y !== x) : [...list, x];
}

export default function MyProfilePage() {
  const { user, views, reload } = useData();
  const { me, reloadProfiles } = useSocial();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!me || dirty) return;
    setName(me.name);
    setBio(me.bio ?? "");
    setPhotos(me.photos);
    setTags(me.tags);
  }, [me, dirty]);

  const mine = useMemo(
    () =>
      views
        .filter((v) => v.mine && (v.mine.status === "tried" || v.mine.favorite))
        .sort((a, b) => Number(b.mine?.favorite) - Number(a.mine?.favorite) || (b.mine?.rating ?? 0) - (a.mine?.rating ?? 0)),
    [views],
  );

  const change = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setDirty(true);
    setMsg(null);
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setErr(null);
    try {
      const room = MAX_PROFILE_PHOTOS - photos.length;
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, room)) {
        urls.push(await store.uploadPhoto(await compressImage(f, 1200, 0.82)));
      }
      change(setPhotos)([...photos, ...urls]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const removed = (me?.photos ?? []).filter((u) => !photos.includes(u));
      await updateMyProfile({ name: name.trim() || me?.name || "Io", bio: bio.trim() || null, photos, tags });
      await Promise.all(removed.map((u) => deleteStoredPhoto(u).catch(() => {})));
      await reloadProfiles();
      await reload();
      setDirty(false);
      setMsg("Profilo salvato");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!hasCloud) {
    return (
      <main className="page">
        <h1 className="h1">Profilo<span className="dot">.</span></h1>
        <p className="notice" style={{ marginTop: 16 }}>Il profilo e la chat funzionano solo con l’archivio condiviso (Supabase).</p>
        <TabBar />
      </main>
    );
  }

  return (
    <main className="page" style={{ paddingBottom: 200 }}>
      <h1 className="h1">
        Profilo<span className="dot">.</span>
      </h1>
      <div className="muted" style={{ marginTop: 6, fontSize: 14 }}>
        {user?.email}
      </div>

      <section style={{ marginTop: 18 }}>
        <div className="label" style={{ marginBottom: 8 }}>
          Foto · {photos.length}/{MAX_PROFILE_PHOTOS} · la prima è la tua immagine
        </div>
        <div className="chips" style={{ ["--bleed" as string]: "20px", gap: 10 }}>
          {photos.map((u, i) => (
            <div key={u} style={{ position: "relative", flex: "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={`Foto ${i + 1}`} style={{ width: 120, height: 150, objectFit: "cover", borderRadius: 18, border: "2px solid var(--ink)", display: "block" }} />
              <button type="button" className="iconbtn" aria-label={`Togli foto ${i + 1}`} onClick={() => change(setPhotos)(photos.filter((x) => x !== u))} style={{ position: "absolute", top: 6, right: 6, width: 32, height: 32, fontSize: 14 }}>
                ✕
              </button>
              {i > 0 && (
                <button type="button" className="pill" onClick={() => change(setPhotos)([u, ...photos.filter((x) => x !== u)])} style={{ position: "absolute", left: 6, bottom: 6, height: 28, padding: "0 10px", fontSize: 12 }}>
                  Metti prima
                </button>
              )}
            </div>
          ))}
          {photos.length < MAX_PROFILE_PHOTOS && (
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} style={{ flex: "none", width: 120, height: 150, borderRadius: 18, border: "2px dashed var(--ink)", background: "var(--paper)", fontSize: 15, fontWeight: 700 }}>
              {busy ? "Carico…" : "+ Foto"}
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
      </section>

      <section className="card" style={{ marginTop: 18, padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
        <label className="field">
          <span className="label">Nome</span>
          <input className="input" value={name} onChange={(e) => change(setName)(e.target.value)} maxLength={40} />
        </label>
        <label className="field">
          <span className="label">Descrizione</span>
          <textarea className="input" value={bio} onChange={(e) => change(setBio)(e.target.value)} maxLength={400} rows={4} placeholder="Cosa ti piace mangiare, dove vai di solito, il tuo piatto del cuore…" />
        </label>
        <div className="field">
          <span className="label">I tuoi gusti</span>
          <div className="tags" style={{ gap: 8 }}>
            {TASTES.map((t) => (
              <button key={t} type="button" aria-pressed={tags.includes(t)} className="pill" onClick={() => change(setTags)(toggle(tags, t))} style={tags.includes(t) ? { background: TYPE_COLORS[t] ?? MOOD_COLOR } : undefined}>
                {t}
              </button>
            ))}
          </div>
        </div>
      </section>

      {err && <div className="error" style={{ marginTop: 12 }}>{err}</div>}

      <section style={{ marginTop: 26 }}>
        <h2 className="h2">I miei ristoranti</h2>
        <div className="muted small" style={{ margin: "4px 0 10px" }}>
          {mine.length} {mine.length === 1 ? "ristorante" : "ristoranti"} · preferiti in cima, poi per voto
        </div>
        {mine.length === 0 ? (
          <p className="muted">Vota un ristorante o mettilo tra i preferiti e lo trovi qui.</p>
        ) : (
          <div className="list">
            {mine.map((v) => (
              <RestaurantRow key={v.id} v={v} rating={v.mine?.rating ?? null} favorite={v.mine?.favorite} />
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 10 }}>
        <Link href="/chat" className="btn block">
          Le tue chat →
        </Link>
        <button
          type="button"
          className="btn block"
          onClick={async () => {
            await store.signOut?.();
            await reload();
          }}
        >
          Esci
        </button>
      </section>

      {dirty && (
        <div className="bottombar" style={{ bottom: "calc(var(--tabbar) + env(safe-area-inset-bottom))", borderTop: "1px solid var(--line)" }}>
          <button type="button" className="btn primary block" disabled={busy} onClick={save}>
            {busy ? "Salvo…" : "Salva il profilo"}
          </button>
        </div>
      )}
      {msg && !dirty && (
        <div className="notice" role="status" style={{ position: "fixed", left: 16, right: 16, bottom: "calc(var(--tabbar) + 16px + env(safe-area-inset-bottom))", zIndex: 30, maxWidth: 488, margin: "0 auto" }}>
          {msg}
        </div>
      )}
      <TabBar />
    </main>
  );
}
