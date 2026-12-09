import { formatScore } from "@/lib/score";
import type { RestaurantView } from "@/lib/types";
import { colorFor } from "../ui";

export function markerLabel(v: RestaurantView): string {
  if (v.score != null) return `★ ${formatScore(v.score)}`;
  if (v.mine?.status === "to_try") return "♥";
  return v.name.length > 14 ? v.name.slice(0, 13) + "…" : v.name;
}

export function markerStyle(v: RestaurantView, selected: boolean): { className: string; background: string } {
  const totry = !selected && v.mine?.status === "to_try" && v.score == null;
  return {
    className: "marker" + (selected ? " sel" : "") + (totry ? " totry" : ""),
    background: selected ? "#FD004B" : totry ? "#FFFCF5" : colorFor(v.types),
  };
}

export interface MapProps {
  views: RestaurantView[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  center: { lat: number; lng: number };
  me: { lat: number; lng: number } | null;
  focus: { lat: number; lng: number; n: number } | null;
}
