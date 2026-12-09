import { findZoneInText } from "./zones.ts";
import type { Price, Status } from "./types.ts";

export interface ParsedEntry {
  name: string;
  zone: string | null;
  price: Price | null;
  types: string[];
  moods: string[];
  rating: number | null;
  status: Status | null;
}

const UNITS: Record<string, number> = {
  zero: 0, uno: 1, una: 1, un: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7,
  otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14,
  quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19,
};
const TENS: Record<string, number> = {
  venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90,
};

/** Italian number word ("sessanta", "trentacinque", "ventotto") or digits → number. */
export function wordToNumber(raw: string): number | null {
  const w = strip(raw.toLowerCase());
  if (/^\d+([.,]\d+)?$/.test(w)) return Number(w.replace(",", "."));
  if (w in UNITS) return UNITS[w];
  if (w === "cento") return 100;
  if (w.startsWith("cento")) {
    const rest = wordToNumber(w.slice(5));
    return rest == null ? null : 100 + rest;
  }
  for (const [t, v] of Object.entries(TENS)) {
    if (w === t) return v;
    if (w.startsWith(t)) {
      const u = UNITS[w.slice(t.length)];
      if (u != null && u < 10) return v + u;
    }
    const elided = t.slice(0, -1);
    if (w === elided + "uno") return v + 1;
    if (w === elided + "otto") return v + 8;
  }
  return null;
}

function strip(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

const NUM = "(\\d+(?:[.,]\\d+)?|[a-zà-ù]+)";

export function priceTier(euro: number): Price {
  if (euro <= 25) return 1;
  if (euro <= 45) return 2;
  if (euro <= 80) return 3;
  return 4;
}

const TYPE_WORDS: Record<string, string[]> = {
  Trattoria: ["trattoria", "osteria", "milanese", "cucina di casa"],
  Pesce: ["pesce", "crudo", "crudi", "frutti di mare", "ostriche"],
  Carne: ["carne", "bisteccheria", "griglia", "steak", "braceria", "fiorentina"],
  Tapas: ["tapas", "spagnolo", "spagnola"],
  Pizza: ["pizza", "pizzeria"],
  Giapponese: ["giapponese", "sushi", "ramen", "izakaya"],
  Etnico: ["etnico", "indiano", "thai", "cinese", "messicano", "peruviano", "coreano", "libanese", "etiope", "vietnamita", "greco"],
  Vegetariano: ["vegetariano", "vegano", "vegan", "veg"],
  Bistrot: ["bistrot", "bistro"],
  Enoteca: ["enoteca", "wine bar", "vineria", "vini naturali"],
  Hamburger: ["hamburger", "burger", "smash burger", "hamburgeria"],
  "Street food": ["street food", "panino", "panini", "kebab", "arancini", "friggitoria"],
};

const MOOD_WORDS: Record<string, string[]> = {
  Romantico: ["romantico", "romantica", "intimo", "intima"],
  Conviviale: ["conviviale", "tra amici", "allegro", "caciarone", "rumoroso"],
  Elegante: ["elegante", "raffinato", "chic", "stellato"],
  Informale: ["informale", "casual", "alla buona", "easy", "semplice"],
  "D'altri tempi": ["d'altri tempi", "altri tempi", "vecchia milano", "storico", "tradizionale", "retro"],
  "Di design": ["di design", "design", "moderno", "moderna"],
  "All'aperto": ["all'aperto", "tavoli fuori", "dehors", "giardino", "terrazza"],
  "Da pranzo di lavoro": ["pranzo di lavoro", "business", "lavoro"],
  "Adatto ai bambini": ["bambini", "bimbi", "per famiglie", "con i figli"],
  "Aperto la domenica": ["aperto la domenica", "aperto di domenica", "anche la domenica"],
  Brunch: ["brunch"],
  Colazione: ["colazione", "colazioni"],
  "Pranzo veloce": ["pranzo veloce", "pausa pranzo"],
  "Cucina aperta dopo le 22": ["cucina aperta tardi", "aperto tardi", "dopo le 22", "fino a tardi", "dopo mezzanotte"],
  "Take away": ["take away", "da asporto", "asporto"],
  "Consegna a domicilio": ["consegna a domicilio", "delivery", "a domicilio"],
  Parcheggio: ["parcheggio"],
  "Fuori porta": ["fuori porta", "fuoriporta", "fuori milano", "gita"],
};

function hasWord(text: string, word: string) {
  return new RegExp(`(^|[^a-z])${strip(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(text);
}

function matchKeywords(text: string, table: Record<string, string[]>): string[] {
  return Object.entries(table)
    .filter(([, words]) => words.some((w) => hasWord(text, w)))
    .map(([k]) => k);
}

const NAME_STOPS = [
  " sui ", " sul ", " sulla ", " in via ", " via ", " in zona ", " zona ", " a ", " al ", " alla ", " ai ",
  " nel ", " nei ", " nella ", " vicino ", " dalle parti ", " in ", " da provare", " le do ", " gli do ",
  " voto ", " prezzo ", " circa ",
];
const LEADING = /^(aggiungi|aggiungere|nuovo ristorante|nuovo|salva|segna|metti)\s+/i;

function extractName(original: string): string {
  let s = original.trim().replace(LEADING, "");
  s = s.split(/[,.;:]/)[0];
  const lower = " " + s.toLowerCase() + " ";
  let cut = lower.length;
  for (const stop of NAME_STOPS) {
    const i = lower.indexOf(stop, 2);
    if (i > 0 && i < cut) cut = i;
  }
  s = (" " + s + " ").slice(1, cut).trim();
  s = s.replace(/^(il|lo|la|i|gli|le)\s+ristorante\s+/i, "").replace(/^ristorante\s+/i, "");
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && /^(di|da|del|della|dei|e|al|alla)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Reads a dictated sentence such as "La Rana Blu sui Navigli, pesce, sui 60 euro, romantico, le do 5 stelle". */
export function parseDictation(input: string): ParsedEntry {
  const text = strip(input.toLowerCase());

  let price: Price | null = null;
  const euro = text.match(new RegExp(`${NUM}\\s*(?:euro|€)`)) ?? text.match(new RegExp(`(?:spesa|prezzo|costa|spendi|spende|sui|sugli|intorno ai)\\s+(?:i\\s+)?${NUM}\\b`));
  if (euro) {
    const n = wordToNumber(euro[1]);
    if (n != null && n >= 5) price = priceTier(n);
  }
  if (price == null) {
    if (/\b(economico|economica|costa poco|low cost)\b/.test(text)) price = 1;
    else if (/\b(caro|cara|costoso|costosa)\b/.test(text)) price = 3;
  }

  let rating: number | null = null;
  const r =
    text.match(new RegExp(`${NUM}\\s*stell[ae]`)) ??
    text.match(new RegExp(`(?:le|gli|ci)\\s+do\\s+(?:un\\s+)?${NUM}`)) ??
    text.match(new RegExp(`voto\\s+${NUM}`));
  if (r) {
    const n = wordToNumber(r[1]);
    if (n != null && n >= 1 && n <= 5) rating = Math.round(n);
  }

  let status: Status | null = null;
  if (/\bda provare\b|\bvoglio provar|\bci voglio andare\b/.test(text)) status = "to_try";
  else if (rating != null || /\b(provato|ci sono stat|ci siamo stati)\b/.test(text)) status = "tried";

  return {
    name: extractName(input),
    zone: findZoneInText(text),
    price,
    types: matchKeywords(text, TYPE_WORDS),
    moods: matchKeywords(text, MOOD_WORDS),
    rating,
    status,
  };
}
