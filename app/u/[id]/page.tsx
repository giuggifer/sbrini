"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { useData } from "@/components/DataProvider";
import { RestaurantRow } from "@/components/RestaurantRow";
import { useSocial } from "@/components/SocialProvider";
import { MOOD_COLOR, TYPE_COLORS } from "@/lib/config";
import { Avatar } from "@/components/Avatar";

export default function FriendPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, views } = useData();
  const { profileById, profiles } = useSocial();
  const p = profileById(id);

  useEffect(() => {
    if (user && id === user.id) router.replace("/profilo");
  }, [user, id, router]);

  const theirs = useMemo(
    () =>
      views
        .map((v) => ({ v, e: v.reviews.find((r) => r.userId === id) }))
        .filter((x) => x.e && x.e.rating != null)
        .sort((a, b) => (b.e!.rating ?? 0) - (a.e!.rating ?? 0)),
    [views, id],
  );

  if (!p) {
    return (
      <main className="page">
        <p className="muted">{profiles.length ? "Profilo non trovato." : "Carico…"}</p>
        <Link href="/chat" className="btn">
          ← Indietro
        </Link>
      </main>
    );
  }

  return (
    <main style={{ paddingBottom: 110 }}>
      <div style={{ position: "relative" }}>
        {p.photos.length > 0 ? (
          <div className="chips" style={{ gap: 0, scrollSnapType: "x mandatory" }}>
            {p.photos.map((u, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={u} src={u} alt={`Foto ${i + 1} di ${p.name}`} style={{ flex: "none", width: "100%", height: 360, objectFit: "cover", scrollSnapAlign: "start" }} />
            ))}
          </div>
        ) : (
          <div style={{ height: 200, background: "var(--sand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Avatar profile={p} size={110} />
          </div>
        )}
        <button type="button" className="iconbtn" aria-label="Indietro" onClick={() => (history.length > 1 ? router.back() : router.push("/chat"))} style={{ position: "absolute", left: 16, top: "calc(16px + env(safe-area-inset-top))" }}>
          ←
        </button>
        {p.photos.length > 1 && (
          <span className="tag" style={{ position: "absolute", right: 16, bottom: 14, background: "var(--paper)", border: "2px solid var(--ink)" }}>
            {p.photos.length} foto · scorri
          </span>
        )}
      </div>

      <div className="page" style={{ paddingTop: 20, paddingBottom: 0, display: "flex", flexDirection: "column", gap: 16 }}>
        <h1 style={{ margin: 0, fontSize: 36, fontWeight: 900, letterSpacing: "-0.035em", lineHeight: 1 }}>{p.name}</h1>
        {p.bio && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, whiteSpace: "pre-wrap" }}>{p.bio}</p>}
        {p.tags.length > 0 && (
          <div className="tags">
            {p.tags.map((t) => (
              <span key={t} className="tag" style={{ background: TYPE_COLORS[t] ?? MOOD_COLOR }}>
                {t}
              </span>
            ))}
          </div>
        )}

        <section>
          <h2 className="h2">I ristoranti di {p.name}</h2>
          <div className="muted small" style={{ margin: "4px 0 10px" }}>
            {theirs.length} votati · dal voto più alto
          </div>
          {theirs.length === 0 ? (
            <p className="muted">Non ha ancora votato nessun ristorante.</p>
          ) : (
            <div className="list">
              {theirs.map(({ v, e }) => (
                <RestaurantRow key={v.id} v={v} rating={e!.rating} favorite={e!.favorite} />
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="bottombar">
        <Link href={`/chat/${p.id}`} className="btn primary block">
          Scrivi a {p.name} →
        </Link>
      </div>
    </main>
  );
}
