"use client";

import { AdvancedMarker, Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";
import { googleMapId } from "@/lib/config";
import { markerLabel, markerStyle, type MapProps } from "./markers";

function Focus({ focus }: { focus: MapProps["focus"] }) {
  const map = useMap();
  useEffect(() => {
    if (map && focus) {
      map.panTo(focus);
      if ((map.getZoom() ?? 0) < 14) map.setZoom(15);
    }
  }, [map, focus]);
  return null;
}

export default function GoogleMapView({ views, selectedId, onSelect, center, me, focus }: MapProps) {
  return (
    <Map
      mapId={googleMapId}
      defaultCenter={center}
      defaultZoom={14}
      gestureHandling="greedy"
      disableDefaultUI
      clickableIcons={false}
      onClick={() => onSelect(null)}
      style={{ width: "100%", height: "100%" }}
    >
      <Focus focus={focus} />
      {me && (
        <AdvancedMarker position={me} zIndex={1}>
          <div
            aria-label="La tua posizione"
            style={{ width: 20, height: 20, borderRadius: "50%", background: "#0082F5", border: "3px solid #fff", boxShadow: "0 0 0 10px rgba(0,130,245,0.18)" }}
          />
        </AdvancedMarker>
      )}
      {views.map((v) => {
        const sel = v.id === selectedId;
        const s = markerStyle(v, sel);
        return (
          <AdvancedMarker key={v.id} position={v} zIndex={sel ? 100 : 10} onClick={() => onSelect(v.id)} title={v.name}>
            <div className={s.className} style={{ background: s.background }}>
              {markerLabel(v)}
            </div>
          </AdvancedMarker>
        );
      })}
    </Map>
  );
}
