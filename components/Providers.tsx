"use client";

import { APIProvider, useMapsLibrary } from "@vis.gl/react-google-maps";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { googleMapsKey, hasGoogle } from "@/lib/config";
import { placeLocation } from "@/lib/google";
import { store } from "@/lib/store";
import { DataProvider, useData } from "./DataProvider";

/** Google lets apps keep coordinates for 30 days: refresh the old ones quietly. */
function CoordsRefresher() {
  const lib = useMapsLibrary("places");
  const { views, ready, reload } = useData();
  const done = useRef(false);
  useEffect(() => {
    if (!lib || !ready || done.current || views.length === 0) return;
    done.current = true;
    const limit = Date.now() - 25 * 24 * 3600 * 1000;
    const stale = views
      .filter((v) => v.googlePlaceId && (!v.coordsUpdatedAt || Date.parse(v.coordsUpdatedAt) < limit))
      .slice(0, 10);
    if (stale.length === 0) return;
    Promise.all(
      stale.map(async (v) => {
        const loc = await placeLocation(lib, v.googlePlaceId!).catch(() => null);
        if (loc) await store.updateRestaurant(v.id, { ...loc, coordsUpdatedAt: new Date().toISOString() });
      }),
    ).then(() => reload());
  }, [lib, ready, views, reload]);
  return null;
}

function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <main className="page" style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 60 }}>
      <div style={{ fontSize: 56, fontWeight: 900, letterSpacing: "-0.04em" }}>
        Sbrini<span className="dot">.</span>
      </div>
      <p style={{ margin: 0, fontSize: 18, lineHeight: 1.4 }}>La mappa dei ristoranti tua e dei tuoi amici.</p>
      {sent ? (
        <div className="notice">Ti abbiamo mandato un link a {email}. Aprilo da questo telefono per entrare.</div>
      ) : (
        <form
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setErr(null);
            try {
              await store.signIn!(email.trim());
              setSent(true);
            } catch (x) {
              setErr(x instanceof Error ? x.message : String(x));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="field">
            <span className="label">La tua email</span>
            <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button className="btn primary block" disabled={busy}>
            {busy ? "Invio…" : "Mandami il link per entrare →"}
          </button>
          {err && <div className="error">{err}</div>}
          <p className="muted small" style={{ margin: 0 }}>
            Sbrini è su invito: se non hai ricevuto l’invito, chiedilo a chi ti ha mandato qui.
          </p>
        </form>
      )}
    </main>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { ready, needsLogin, error } = useData();
  if (!ready) return <main className="page muted">Carico…</main>;
  if (needsLogin) return <Login />;
  return (
    <>
      {error && (
        <div className="page" style={{ paddingBottom: 0 }}>
          <div className="notice">Non riesco a leggere l’archivio: {error}</div>
        </div>
      )}
      {children}
    </>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const inner = (
    <DataProvider>
      {hasGoogle && <CoordsRefresher />}
      <div className="app">
        <Suspense>
          <Gate>{children}</Gate>
        </Suspense>
      </div>
    </DataProvider>
  );
  return hasGoogle ? (
    <APIProvider apiKey={googleMapsKey} language="it" region="IT">
      {inner}
    </APIProvider>
  ) : (
    inner
  );
}
