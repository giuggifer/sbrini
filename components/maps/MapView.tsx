"use client";

import dynamic from "next/dynamic";
import { hasGoogle } from "@/lib/config";
import type { MapProps } from "./markers";

const GoogleMapView = dynamic(() => import("./GoogleMapView"), { ssr: false });
const OpenMapView = dynamic(() => import("./OpenMapView"), { ssr: false });

export function MapView(props: MapProps) {
  return hasGoogle ? <GoogleMapView {...props} /> : <OpenMapView {...props} />;
}
