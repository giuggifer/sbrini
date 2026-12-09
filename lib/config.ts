export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
export const googleMapId = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID";

export const hasCloud = Boolean(supabaseUrl && supabaseAnonKey);
export const hasGoogle = Boolean(googleMapsKey);

export const MILANO = { lat: 45.4642, lng: 9.19 };

export const TYPES = [
  "Trattoria",
  "Pesce",
  "Carne",
  "Tapas",
  "Pizza",
  "Giapponese",
  "Etnico",
  "Vegetariano",
  "Bistrot",
  "Enoteca",
  "Hamburger",
  "Street food",
] as const;

export const MOODS = [
  "Romantico",
  "Conviviale",
  "Elegante",
  "Informale",
  "D'altri tempi",
  "Di design",
  "All'aperto",
  "Da pranzo di lavoro",
] as const;

/** Practical tips, shown with the atmosphere and saved in the same list. */
export const TIPS = [
  "Adatto ai bambini",
  "Aperto la domenica",
  "Brunch",
  "Colazione",
  "Pranzo veloce",
  "Cucina aperta dopo le 22",
  "Take away",
  "Consegna a domicilio",
  "Parcheggio",
  "Fuori porta",
] as const;

export const PRICES = [
  { value: 1, label: "€", range: "fino a 25 €" },
  { value: 2, label: "€€", range: "25–45 €" },
  { value: 3, label: "€€€", range: "45–80 €" },
  { value: 4, label: "€€€€", range: "oltre 80 €" },
] as const;

/** Sticker colours from the design, one per type. Text on them is always ink. */
export const TYPE_COLORS: Record<string, string> = {
  Trattoria: "#FFB23E",
  Pesce: "#0082F5",
  Carne: "#FD004B",
  Tapas: "#FB8400",
  Pizza: "#FFB23E",
  Giapponese: "#94DCFF",
  Etnico: "#00BAC7",
  Vegetariano: "#00AE70",
  Bistrot: "#FFC2D4",
  Enoteca: "#C9B6FF",
  Hamburger: "#FB8400",
  "Street food": "#FFB23E",
};

export const MOOD_COLOR = "#FFC2D4";
export const TIP_COLOR = "#D4F0DC";
