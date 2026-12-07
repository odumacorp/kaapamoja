"use client";

import dynamic from "next/dynamic";
import type { MapPlace } from "./AreaMap";

const AreaMap = dynamic(() => import("./AreaMap"), { ssr: false, loading: () => <div className="h-72 animate-pulse rounded-card bg-line" /> });

export function AreaMapLazy(props: { lat: number; lng: number; exact: boolean; places: MapPlace[] }) {
  return <AreaMap {...props} />;
}
