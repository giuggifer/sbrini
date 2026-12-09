import type { RestaurantView } from "./types";

export interface Filters {
  q: string;
  zone: string | null;
  prices: number[];
  types: string[];
  moods: string[];
  nearMe: boolean;
}

export const EMPTY_FILTERS: Filters = { q: "", zone: null, prices: [], types: [], moods: [], nearMe: false };

export type Sort = "miei" | "pop" | "dist";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function applyFilters(list: RestaurantView[], f: Filters): RestaurantView[] {
  const q = norm(f.q.trim());
  return list.filter((r) => {
    if (q && !norm([r.name, r.zone ?? "", r.address ?? "", ...r.types, ...r.moods].join(" ")).includes(q)) return false;
    if (f.zone && r.zone !== f.zone) return false;
    if (f.prices.length && (r.price == null || !f.prices.includes(r.price))) return false;
    if (f.types.length && !f.types.some((t) => r.types.includes(t))) return false;
    if (f.moods.length && !f.moods.some((m) => r.moods.includes(m))) return false;
    if (f.nearMe && r.distanceM != null && r.distanceM > 2000) return false;
    return true;
  });
}

export function sortViews(list: RestaurantView[], sort: Sort): RestaurantView[] {
  const out = [...list];
  const byName = (a: RestaurantView, b: RestaurantView) => a.name.localeCompare(b.name, "it");
  if (sort === "miei") {
    out.sort(
      (a, b) =>
        Number(b.mine?.favorite ?? false) - Number(a.mine?.favorite ?? false) ||
        (b.mine?.rating ?? 0) - (a.mine?.rating ?? 0) ||
        byName(a, b),
    );
  } else if (sort === "pop") {
    out.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.votes - a.votes || byName(a, b));
  } else {
    out.sort((a, b) => (a.distanceM ?? Infinity) - (b.distanceM ?? Infinity) || byName(a, b));
  }
  return out;
}

export function activeCount(f: Filters): number {
  return (f.zone ? 1 : 0) + f.prices.length + f.types.length + f.moods.length;
}
