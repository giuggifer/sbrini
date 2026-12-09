"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useData } from "@/components/DataProvider";
import { Cover, useGooglePhotos } from "@/components/Photo";
import { MoodTag, Stars, TypeTag, priceLabel } from "@/components/ui";
import { hasGoogle } from "@/lib/config";
import { formatDistance } from "@/lib/geo";
import { compressImage } from "@/lib/photos";
import { formatScore } from "@/lib/score";
import { store, type EntryPatch } from "@/lib/store";

function GooglePicker({ placeId, onPick, onClose }: { placeId: string; onPick: (i: number) => void; onClose: () => void }) {
  const photos = useGooglePhotos(placeId);
  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Foto da Google">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 className="h2">Foto da Google</h2>
          <button type="button" className="iconbtn" aria-label="Chiudi" onClick={onClose}>
            ✕
          </button>
        </div>
        {!photos ? (
          <p className="muted">Carico le foto…</p>
        ) : photos.length === 0 ? (
          <p className="muted">Google non ha foto di questo locale.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 8 }}>
            {photos.map((p, i) => (
              <button key={p.url} type="button" onClick={() => onPick(i)} style={{ padding: 0, border: "2px solid var(--ink)", borderRadius: 14, overflow: "hidden", background: "none", aspectRatio: "1" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Foto ${i + 1}${p.author ? " di " + p.author : ""}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </button>
            ))}
          </div>
        )}
        <p className="muted small">Foto: Google. Le foto di Google si caricano ogni volta e non vengono salvate da Sbrini.</p>
      </div>
    </>
  );
}

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { byId, reload, ready } = useData();
  const r = byId(id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);

  if (!ready) return <main className="page muted">Carico…</main>;
  if (!r)
    return (
      <main className="page">
        <p>Ristorante non trovato.</p>
        <Link href="/" className="btn">
          ← Torna alla mappa
        </Link>
      </main>
    );

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const save = (patch: EntryPatch) => run(() => store.saveEntry(r.id, patch));
  const mine = r.mine;
  const others = r.reviews.filter((e) => e.userId !== mine?.userId && e.note);
  const directions = `https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}${r.googlePlaceId ? `&query_place_id=${r.googlePlaceId}` : ""}`;

  return (
    <main style={{ paddingBottom: 110 }}>
      <div style={{ position: "relative", height: 250 }}>
        <Cover r={r} radius={0} google credit />
        <button type="button" className="iconbtn" aria-label="Indietro" onClick={() => (history.length > 1 ? router.back() : router.push("/"))} style={{ position: "absolute", left: 16, top: "calc(16px + env(safe-area-inset-top))" }}>
          ←
        </button>
        <button
          type="button"
          className="iconbtn"
          aria-label={mine?.favorite ? "Togli dai preferiti" : "Aggiungi ai preferiti"}
          aria-pressed={!!mine?.favorite}
          disabled={busy}
          onClick={() => save({ favorite: !mine?.favorite, status: mine?.status ?? "to_try" })}
          style={{ position: "absolute", right: 16, top: "calc(16px + env(safe-area-inset-top))", background: mine?.favorite ? "var(--pink)" : "var(--paper)" }}
        >
          ♥
        </button>
        <div style={{ position: "absolute", right: 14, bottom: -18, display: "flex", gap: 6 }}>
          <button type="button" className="pill" disabled={busy} onClick={() => file.current?.click()} style={{ fontWeight: 700 }}>
            + Dal telefono
          </button>
          {hasGoogle && r.googlePlaceId && (
            <button type="button" className="pill" onClick={() => setPicker(true)} style={{ background: "var(--yellow)", fontWeight: 700, transform: "rotate(-3deg)" }}>
              ↻ Da Google
            </button>
          )}
        </div>
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            run(async () => {
              const blob = await compressImage(f, store.mode === "local" ? 800 : 1600, store.mode === "local" ? 0.7 : 0.82);
              const url = await store.uploadPhoto(blob);
              await store.updateRestaurant(r.id, { photoUrl: url, googlePhotoIndex: null });
            });
            e.target.value = "";
          }}
        />
      </div>

      <div className="page" style={{ paddingTop: 30, paddingBottom: 0, display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 36, fontWeight: 900, letterSpacing: "-0.035em", lineHeight: 1 }}>{r.name}</h1>
          <div className="muted" style={{ marginTop: 6, fontSize: 14 }}>
            {[priceLabel(r.price), r.zone, r.address, formatDistance(r.distanceM)].filter(Boolean).join(" · ")}
          </div>
        </div>

        {(r.types.length > 0 || r.moods.length > 0) && (
          <div className="tags">
            {r.types.map((t) => (
              <TypeTag key={t} name={t} />
            ))}
            {r.moods.map((m) => (
              <MoodTag key={m} name={m} />
            ))}
          </div>
        )}

        <div className="seg" role="group" aria-label="Stato">
          <button type="button" className={mine?.status === "tried" ? "on" : ""} disabled={busy} onClick={() => save({ status: "tried" })}>
            ✓ Provato
          </button>
          <button type="button" className={mine?.status === "to_try" ? "on" : ""} disabled={busy} onClick={() => save({ status: "to_try" })}>
            ♥ Da provare
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 12 }}>
          <div style={{ padding: 14, borderRadius: 22, background: "var(--pink)", border: "2px solid var(--ink)", transform: "rotate(-1.5deg)" }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Voto di tutti</div>
            <div style={{ fontSize: 40, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.05 }}>{formatScore(r.score)}★</div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>
              {r.votes} {r.votes === 1 ? "voto" : "voti"}
              {r.avg != null && r.votes > 0 ? ` · media ${formatScore(r.avg)}` : ""}
            </div>
          </div>
          <div style={{ padding: 14, borderRadius: 22, background: "var(--purple)", color: "#fff", border: "2px solid var(--ink)", transform: "rotate(1.5deg)" }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Il tuo voto</div>
            <div style={{ marginTop: 4 }}>
              <Stars value={mine?.rating ?? null} onChange={(v) => save({ rating: v, status: "tried" })} color="#FFB23E" off="rgba(255,255,255,0.35)" size={24} />
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#E4D9FF" }}>{mine?.rating ? "Tocca per cambiare" : "Tocca per votare"}</div>
          </div>
        </div>

        {err && <div className="error">{err}</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 className="h2">Recensioni</h2>
            <button
              type="button"
              onClick={() => {
                setNote(mine?.note ?? "");
                setWriting(true);
              }}
              style={{ border: 0, background: "none", padding: "10px 0", fontSize: 14, fontWeight: 700 }}
            >
              {mine?.note ? "Modifica la tua →" : "Scrivi la tua →"}
            </button>
          </div>
          {mine?.note && (
            <div className="card" style={{ padding: "12px 14px", borderRadius: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <span style={{ fontWeight: 700 }}>Tu</span>
                {mine.rating && <span style={{ color: "var(--purple)" }}>{"★".repeat(mine.rating)}</span>}
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 15, lineHeight: 1.4, whiteSpace: "pre-wrap" }}>{mine.note}</p>
            </div>
          )}
          {others.map((e) => (
            <div key={e.userId} className="card" style={{ padding: "12px 14px", borderRadius: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <Link href={`/u/${e.userId}`} style={{ fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>{e.userName}</Link>
                {e.rating && <span className="dot">{"★".repeat(e.rating)}</span>}
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 15, lineHeight: 1.4, whiteSpace: "pre-wrap" }}>{e.note}</p>
            </div>
          ))}
          {!mine?.note && others.length === 0 && <p className="muted" style={{ margin: 0 }}>Ancora nessuna recensione.</p>}
        </div>
      </div>

      <div className="bottombar">
        <Link href={`/aggiungi?modifica=${r.id}`} className="btn" style={{ flex: 1 }}>
          Modifica
        </Link>
        <a href={directions} target="_blank" rel="noreferrer" className="btn primary" style={{ flex: 2 }}>
          Indicazioni ↗
        </a>
      </div>

      {picker && r.googlePlaceId && (
        <GooglePicker
          placeId={r.googlePlaceId}
          onClose={() => setPicker(false)}
          onPick={(i) => {
            setPicker(false);
            run(() => store.updateRestaurant(r.id, { googlePhotoIndex: i, photoUrl: null }));
          }}
        />
      )}

      {writing && (
        <>
          <div className="sheet-backdrop" onClick={() => setWriting(false)} />
          <form
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="La tua recensione"
            onSubmit={(e) => {
              e.preventDefault();
              setWriting(false);
              save({ note: note.trim() || null, status: mine?.status === "to_try" ? "tried" : mine?.status ?? "tried" });
            }}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <h2 className="h2">La tua recensione</h2>
            <Stars value={mine?.rating ?? null} onChange={(v) => save({ rating: v, status: "tried" })} />
            <textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Piatto consigliato, servizio, quando andarci…" autoFocus rows={5} />
            <button className="btn primary block">Salva</button>
          </form>
        </>
      )}
    </main>
  );
}
