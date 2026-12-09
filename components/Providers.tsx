"use client";

import { APIProvider, useMapsLibrary } from "@vis.gl/react-google-maps";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { googleMapsKey, hasGoogle } from "@/lib/config";
import { placeLocation } from "@/lib/google";
import { store } from "@/lib/store";
import { DataProvider, useData } from "./DataProvider";
import { Logo } from "./Logo";
import { SocialProvider } from "./SocialProvider";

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
  const { reload } = useData();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page" style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 60 }}>
      <Logo size={60} />
      <p style={{ margin: 0, fontSize: 18, lineHeight: 1.4 }}>La mappa dei ristoranti tua e dei tuoi amici.</p>
      {step === "email" ? (
        <form
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await store.signIn!(email.trim());
              setStep("code");
            });
          }}
        >
          <label className="field">
            <span className="label">La tua email</span>
            <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button className="btn primary block" disabled={busy}>
            {busy ? "Invio…" : "Mandami il codice →"}
          </button>
          {err && <div className="error">{err}</div>}
          <p className="muted small" style={{ margin: 0 }}>
            Sbrini è su invito: se non hai ricevuto l’invito, chiedilo a chi ti ha mandato qui. Entri una volta e resti dentro.
          </p>
        </form>
      ) : (
        <form
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await store.verifyCode!(email.trim(), code);
              await reload();
            });
          }}
        >
          <label className="field">
            <span className="label">Codice ricevuto a {email}</span>
            <input
              className="input"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]*"
              maxLength={9}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={{ fontSize: 28, fontWeight: 800, letterSpacing: "0.3em", textAlign: "center", height: 64 }}
            />
          </label>
          <button className="btn primary block" disabled={busy || code.replace(/\D/g, "").length < 6}>
            {busy ? "Controllo…" : "Entra →"}
          </button>
          {err && <div className="error">{err}</div>}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <button type="button" className="pill" onClick={() => { setStep("email"); setCode(""); setErr(null); }}>
              ← Cambia email
            </button>
            <button type="button" className="pill dashed" disabled={busy} onClick={() => run(() => store.signIn!(email.trim()))}>
              Rimanda il codice
            </button>
          </div>
        </form>
      )}
    </main>
  );
}

/** Pages anyone can open, signed in or not. */
const PUBLIC_PATHS = ["/installa"];

function Gate({ children }: { children: ReactNode }) {
  const { ready, needsLogin, error } = useData();
  const path = usePathname();
  if (PUBLIC_PATHS.includes(path)) return <>{children}</>;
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
      <SocialProvider>
        <div className="app">
          <Suspense>
            <Gate>{children}</Gate>
          </Suspense>
        </div>
      </SocialProvider>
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
