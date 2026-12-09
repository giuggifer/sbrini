"use client";

import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { useEffect, useState } from "react";
import { hasGoogle } from "@/lib/config";
import { placePhotos, type PlacePhoto } from "@/lib/google";
import type { Restaurant } from "@/lib/types";
import { colorFor } from "./ui";

// Kept only in memory for this visit; Google photos are never stored.
const cache = new Map<string, Promise<PlacePhoto[]>>();

export function useGooglePhotos(placeId: string | null, enabled = true): PlacePhoto[] | null {
  const lib = hasGoogle ? useMapsLibrary("places") : null; // eslint-disable-line react-hooks/rules-of-hooks
  const [photos, setPhotos] = useState<PlacePhoto[] | null>(null);
  useEffect(() => {
    if (!lib || !placeId || !enabled) return;
    let alive = true;
    if (!cache.has(placeId)) cache.set(placeId, placePhotos(lib, placeId).catch(() => []));
    cache.get(placeId)!.then((p) => alive && setPhotos(p));
    return () => {
      alive = false;
    };
  }, [lib, placeId, enabled]);
  return photos;
}

/** The restaurant's cover: own photo, else the chosen Google photo (live), else its initial. */
export function Cover({
  r,
  size,
  radius = 14,
  google = false,
  credit = false,
}: {
  r: Pick<Restaurant, "name" | "photoUrl" | "googlePlaceId" | "googlePhotoIndex" | "types">;
  size?: number;
  radius?: number;
  google?: boolean;
  credit?: boolean;
}) {
  const useGoogle = google && !r.photoUrl && r.googlePhotoIndex != null;
  const photos = useGooglePhotos(r.googlePlaceId, useGoogle);
  const gp = useGoogle && photos ? photos[r.googlePhotoIndex!] ?? photos[0] : null;
  const src = r.photoUrl ?? gp?.url ?? null;
  const box = size ? { width: size, height: size } : { width: "100%", height: "100%" };
  return (
    <div className="thumb" style={{ ...box, borderRadius: radius, background: colorFor(r.types), position: "relative" }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <span aria-hidden="true" style={{ fontSize: size ? size * 0.42 : 72 }}>
          {r.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      {credit && gp && (
        <span style={{ position: "absolute", left: 12, bottom: 12, padding: "3px 8px", borderRadius: 6, background: "rgba(255,255,255,0.88)", fontSize: 11 }}>
          Foto: Google
          {gp.author ? (
            <>
              {" · "}
              {gp.authorUri ? (
                <a href={gp.authorUri} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>
                  {gp.author}
                </a>
              ) : (
                gp.author
              )}
            </>
          ) : null}
        </span>
      )}
    </div>
  );
}
