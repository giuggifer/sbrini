"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { MILANO, hasCloud } from "@/lib/config";
import { supabase } from "@/lib/store/cloud";
import { EMPTY_FILTERS, type Filters, type Sort } from "@/lib/filters";
import { distanceM, type LatLng } from "@/lib/geo";
import { globalMean, popularity } from "@/lib/score";
import { store } from "@/lib/store";
import type { Entry, Restaurant, RestaurantView, User } from "@/lib/types";

interface DataState {
  ready: boolean;
  error: string | null;
  user: User | null;
  needsLogin: boolean;
  views: RestaurantView[];
  byId: (id: string) => RestaurantView | undefined;
  reload: () => Promise<void>;
  filters: Filters;
  setFilters: (f: Filters) => void;
  sort: Sort;
  setSort: (s: Sort) => void;
  position: LatLng | null;
  center: LatLng;
  locate: () => Promise<LatLng | null>;
}

const Ctx = createContext<DataState | null>(null);

export function useData(): DataState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData outside DataProvider");
  return v;
}

function buildViews(restaurants: Restaurant[], entries: Entry[], me: string | null, pos: LatLng | null): RestaurantView[] {
  const mean = globalMean(entries);
  const by = new Map<string, Entry[]>();
  for (const e of entries) by.set(e.restaurantId, [...(by.get(e.restaurantId) ?? []), e]);
  return restaurants.map((r) => {
    const es = by.get(r.id) ?? [];
    const ratings = es.map((e) => e.rating).filter((x): x is number => x != null);
    return {
      ...r,
      votes: ratings.length,
      avg: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
      score: popularity(ratings, mean),
      mine: es.find((e) => e.userId === me) ?? null,
      reviews: es.filter((e) => e.note || e.rating != null).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      distanceM: pos ? distanceM(pos, r) : null,
    };
  });
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<Sort>("pop");
  const [position, setPosition] = useState<LatLng | null>(null);

  const reload = useCallback(async () => {
    try {
      const u = await store.currentUser();
      setUser(u);
      if (u) {
        const d = await store.load();
        setRestaurants(d.restaurants);
        setEntries(d.entries);
      }
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Signing in or out (also in another tab) refreshes everything.
  useEffect(() => {
    if (!hasCloud) return;
    const { data } = supabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") reload();
    });
    return () => data.subscription.unsubscribe();
  }, [reload]);

  // Quietly pick up a position the user already allowed.
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.permissions) return;
    navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((p) => {
        if (p.state === "granted") locate();
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locate = useCallback(
    () =>
      new Promise<LatLng | null>((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        navigator.geolocation.getCurrentPosition(
          (p) => {
            const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
            setPosition(pos);
            resolve(pos);
          },
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
      }),
    [],
  );

  const views = useMemo(() => buildViews(restaurants, entries, user?.id ?? null, position), [restaurants, entries, user, position]);
  const byId = useCallback((id: string) => views.find((v) => v.id === id), [views]);

  const value: DataState = {
    ready,
    error,
    user,
    needsLogin: ready && store.mode === "cloud" && !user,
    views,
    byId,
    reload,
    filters,
    setFilters,
    sort,
    setSort,
    position,
    center: position ?? MILANO,
    locate,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
