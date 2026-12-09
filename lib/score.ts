import type { Entry } from "./types.ts";

/** How many votes the overall average counts as, before a place has its own. */
export const PRIOR_WEIGHT = 5;
export const DEFAULT_MEAN = 3.5;

export function globalMean(entries: Entry[]): number {
  const r = entries.map((e) => e.rating).filter((x): x is number => x != null);
  if (r.length === 0) return DEFAULT_MEAN;
  return r.reduce((a, b) => a + b, 0) / r.length;
}

/**
 * Popularity: the place's average pulled towards the overall average,
 * so one 5-star vote does not beat twenty 4.5s.
 */
export function popularity(ratings: number[], mean: number, weight = PRIOR_WEIGHT): number | null {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((a, b) => a + b, 0);
  return (mean * weight + sum) / (weight + ratings.length);
}

export function formatScore(x: number | null): string {
  if (x == null) return "–";
  return x.toFixed(1).replace(".", ",");
}
