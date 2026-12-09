"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { markerLabel, markerStyle, type MapProps } from "./markers";

maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

/** Map used while no Google key is set: OpenFreeMap tiles, only Sbrini's own data on it. */
export default function OpenMapView({ views, selectedId, onSelect, center, me, focus }: MapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, maplibregl.Marker>());
  const meMarker = useRef<maplibregl.Marker | null>(null);
  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!box.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [center.lng, center.lat],
      zoom: 13.5,
      attributionControl: { compact: true },
    });
    m.on("click", (e: maplibregl.MapMouseEvent) => {
      if ((e.originalEvent.target as HTMLElement).closest(".marker")) return;
      select.current(null);
    });
    map.current = m;
    const all = markers.current;
    return () => {
      all.clear();
      meMarker.current = null;
      m.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const v of views) {
      seen.add(v.id);
      const sel = v.id === selectedId;
      const s = markerStyle(v, sel);
      let mk = markers.current.get(v.id);
      if (!mk) {
        const el = document.createElement("button");
        el.type = "button";
        const id = v.id;
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          select.current(id);
        });
        mk = new maplibregl.Marker({ element: el }).setLngLat([v.lng, v.lat]).addTo(m);
        markers.current.set(v.id, mk);
      }
      mk.setLngLat([v.lng, v.lat]);
      const el = mk.getElement();
      el.className = s.className + " maplibregl-marker";
      el.style.background = s.background;
      el.style.zIndex = sel ? "100" : "10";
      el.textContent = markerLabel(v);
      el.setAttribute("aria-label", v.name);
    }
    for (const [id, mk] of markers.current) {
      if (!seen.has(id)) {
        mk.remove();
        markers.current.delete(id);
      }
    }
  }, [views, selectedId]);

  useEffect(() => {
    const m = map.current;
    if (!m || !me) return;
    if (!meMarker.current) {
      const el = document.createElement("div");
      el.setAttribute("aria-label", "La tua posizione");
      el.style.cssText =
        "width:20px;height:20px;border-radius:50%;background:#0082F5;border:3px solid #fff;box-shadow:0 0 0 10px rgba(0,130,245,0.18)";
      meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(m);
    } else meMarker.current.setLngLat([me.lng, me.lat]);
  }, [me]);

  useEffect(() => {
    if (map.current && focus) map.current.easeTo({ center: [focus.lng, focus.lat], zoom: Math.max(map.current.getZoom(), 15) });
  }, [focus]);

  return <div ref={box} style={{ width: "100%", height: "100%" }} />;
}
