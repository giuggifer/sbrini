import { distanceM, type LatLng } from "./geo.ts";

/**
 * Milan areas with an approximate centre. Used to suggest a zone from a
 * position; the user can always change it.
 */
export const ZONES: { name: string; lat: number; lng: number; aliases?: string[] }[] = [
  { name: "Duomo", lat: 45.4642, lng: 9.19, aliases: ["centro"] },
  { name: "Brera", lat: 45.4719, lng: 9.1876 },
  { name: "Navigli", lat: 45.452, lng: 9.175, aliases: ["naviglio", "darsena"] },
  { name: "Ticinese", lat: 45.4545, lng: 9.1825, aliases: ["colonne"] },
  { name: "Tortona", lat: 45.4525, lng: 9.165, aliases: ["porta genova"] },
  { name: "Porta Romana", lat: 45.452, lng: 9.203 },
  { name: "Porta Venezia", lat: 45.4745, lng: 9.205, aliases: ["lazzaretto"] },
  { name: "Isola", lat: 45.488, lng: 9.189 },
  { name: "Porta Nuova", lat: 45.4825, lng: 9.1895, aliases: ["garibaldi", "gae aulenti"] },
  { name: "Centrale", lat: 45.486, lng: 9.204 },
  { name: "Loreto", lat: 45.486, lng: 9.216 },
  { name: "NoLo", lat: 45.496, lng: 9.216, aliases: ["nolo", "pasteur"] },
  { name: "Città Studi", lat: 45.478, lng: 9.228, aliases: ["citta studi", "politecnico"] },
  { name: "Lambrate", lat: 45.484, lng: 9.24 },
  { name: "Ortica", lat: 45.471, lng: 9.247 },
  { name: "Sarpi", lat: 45.48, lng: 9.176, aliases: ["chinatown", "paolo sarpi"] },
  { name: "Sempione", lat: 45.476, lng: 9.165, aliases: ["arco della pace"] },
  { name: "Magenta", lat: 45.466, lng: 9.173, aliases: ["sant'ambrogio", "cadorna"] },
  { name: "CityLife", lat: 45.478, lng: 9.156, aliases: ["city life", "fiera"] },
  { name: "San Siro", lat: 45.478, lng: 9.124 },
  { name: "Bovisa", lat: 45.503, lng: 9.162 },
  { name: "Dergano", lat: 45.505, lng: 9.18 },
  { name: "Niguarda", lat: 45.516, lng: 9.192 },
  { name: "Bicocca", lat: 45.518, lng: 9.213 },
  { name: "Bocconi", lat: 45.448, lng: 9.19 },
  { name: "Corvetto", lat: 45.438, lng: 9.223 },
  { name: "Barona", lat: 45.435, lng: 9.163 },
  { name: "Porta Vittoria", lat: 45.461, lng: 9.214, aliases: ["XXII marzo", "ventidue marzo"] },
];

export function nearestZone(p: LatLng): string {
  let best = ZONES[0];
  let bestD = Infinity;
  for (const z of ZONES) {
    const d = distanceM(p, z);
    if (d < bestD) {
      best = z;
      bestD = d;
    }
  }
  return best.name;
}

export function findZoneInText(text: string): string | null {
  const t = text.toLowerCase();
  for (const z of ZONES) {
    const names = [z.name.toLowerCase(), ...(z.aliases ?? []).map((a) => a.toLowerCase())];
    if (names.some((n) => new RegExp(`(^|[^a-zà-ù])${escapeRe(n)}([^a-zà-ù]|$)`).test(t))) return z.name;
  }
  return null;
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
