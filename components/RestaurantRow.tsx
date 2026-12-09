"use client";

import Link from "next/link";
import type { RestaurantView } from "@/lib/types";
import { Cover } from "./Photo";
import { priceLabel } from "./ui";

/** Compact restaurant row with someone's own rating on the right. */
export function RestaurantRow({ v, rating, favorite }: { v: RestaurantView; rating: number | null; favorite?: boolean }) {
  return (
    <Link href={`/r/${v.id}`} className="card row">
      <Cover r={v} size={56} google />
      <div className="main">
        <div className="name">{v.name}</div>
        <div className="sub">{[v.types[0], v.moods[0], priceLabel(v.price), v.zone].filter(Boolean).join(" · ")}</div>
      </div>
      <div className="score">
        {rating ? (
          <>
            <span style={{ color: "var(--purple)" }}>★</span> {rating}
          </>
        ) : (
          <span style={{ fontSize: 13, fontWeight: 700 }}>Da provare</span>
        )}
        {favorite && <div style={{ fontSize: 13, color: "#F2133C" }}>♥</div>}
      </div>
    </Link>
  );
}
