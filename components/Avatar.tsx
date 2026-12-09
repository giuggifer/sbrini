"use client";

import type { Profile } from "@/lib/social";

/** Round avatar: the first profile photo, else the initial on black. */
export function Avatar({ profile, name, size = 44 }: { profile?: Profile; name?: string; size?: number }) {
  const photo = profile?.photos?.[0];
  const label = profile?.name ?? name ?? "?";
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        flex: "none",
        borderRadius: "50%",
        background: "var(--ink)",
        color: "var(--paper)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.4,
        fontWeight: 800,
        overflow: "hidden",
        border: photo ? "2px solid var(--ink)" : undefined,
      }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        label.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
