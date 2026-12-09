"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Device = "ios" | "android" | "desktop";

function detect(): Device {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
      <span style={{ flex: "none", width: 30, height: 30, borderRadius: "50%", background: "#F2133C", border: "2px solid var(--ink)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900 }}>{n}</span>
      <span style={{ fontSize: 16, lineHeight: 1.45, paddingTop: 3 }}>{children}</span>
    </li>
  );
}

/** Opened from the QR code: explains how to put Sbrini on the home screen. */
export default function InstallPage() {
  const [device, setDevice] = useState<Device>("desktop");
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    setDevice(detect());
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  return (
    <main className="page" style={{ display: "flex", flexDirection: "column", gap: 20, paddingTop: 48 }}>
      <Logo size={56} />
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/apple-icon.png" alt="Icona di Sbrini" width={72} height={72} style={{ borderRadius: 18, border: "2px solid var(--ink)" }} />
        <div>
          <h1 className="h2" style={{ fontSize: 26 }}>Installa Sbrini</h1>
          <div className="muted small">Gratis · niente store · si aggiorna da sola</div>
        </div>
      </div>

      {installed ? (
        <div className="notice">Sbrini è già installata su questo telefono.</div>
      ) : device === "ios" ? (
        <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <Step n={1}>Apri questa pagina in <b>Safari</b>.</Step>
          <Step n={2}>
            Tocca <b>Condividi</b>{" "}
            <svg aria-label="icona Condividi" role="img" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-3px" }}>
              <path d="M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
            </svg>{" "}
            nella barra in basso.
          </Step>
          <Step n={3}>Scorri e scegli <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.</Step>
          <Step n={4}>Apri Sbrini dall’icona col cuore ed entra con il codice che ti arriva via email.</Step>
        </ol>
      ) : device === "android" ? (
        prompt ? (
          <button
            type="button"
            className="btn primary block"
            onClick={async () => {
              await prompt.prompt();
              const r = await prompt.userChoice;
              if (r.outcome === "accepted") setInstalled(true);
              setPrompt(null);
            }}
          >
            Installa Sbrini →
          </button>
        ) : (
          <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 14 }}>
            <Step n={1}>Apri questa pagina in <b>Chrome</b>.</Step>
            <Step n={2}>Tocca il menu <b>⋮</b> in alto a destra.</Step>
            <Step n={3}>Scegli <b>Installa app</b> (o <b>Aggiungi a schermata Home</b>).</Step>
            <Step n={4}>Apri Sbrini dall’icona col cuore ed entra con il codice che ti arriva via email.</Step>
          </ol>
        )
      ) : (
        <div className="notice">Sbrini è fatta per il telefono: inquadra il QR code con la fotocamera, oppure apri sbrini.app dal telefono.</div>
      )}

      <Link href="/" className="btn block">
        Apri Sbrini nel browser
      </Link>
    </main>
  );
}
