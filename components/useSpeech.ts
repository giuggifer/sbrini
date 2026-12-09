"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Minimal types for the Web Speech API (prefixed in Safari). */
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type Ctor = new () => SpeechRecognitionLike;

function getCtor(): Ctor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const MESSAGES: Record<string, string> = {
  "not-allowed": "Il microfono non è autorizzato: abilitalo nelle impostazioni del browser.",
  "service-not-allowed": "Il riconoscimento vocale non è disponibile qui.",
  "no-speech": "Non ho sentito niente: riprova.",
  network: "Serve la connessione per la dettatura.",
};

/** Dictation in Italian. `text` grows while you talk; `onDone` gets the final sentence. */
export function useSpeech(onDone?: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<SpeechRecognitionLike | null>(null);
  const finalText = useRef("");
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    setSupported(getCtor() != null);
    return () => rec.current?.abort();
  }, []);

  const start = useCallback(() => {
    const C = getCtor();
    if (!C) return;
    rec.current?.abort();
    const r = new C();
    r.lang = "it-IT";
    r.interimResults = true;
    // On iPhone, continuous mode never returns the final text.
    r.continuous = false;
    finalText.current = "";
    setText("");
    setError(null);
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText.current += res[0].transcript;
        else interim += res[0].transcript;
      }
      setText((finalText.current + " " + interim).trim());
    };
    r.onerror = (e) => {
      if (e.error !== "aborted") setError(MESSAGES[e.error] ?? `Errore dettatura (${e.error})`);
    };
    r.onend = () => {
      setListening(false);
      const t = finalText.current.trim();
      if (t) {
        setText(t);
        done.current?.(t);
      }
    };
    rec.current = r;
    setListening(true);
    r.start();
  }, []);

  const stop = useCallback(() => rec.current?.stop(), []);

  return { supported, listening, text, setText, error, start, stop };
}
