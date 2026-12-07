"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "./worker";
import "maplibre-gl/dist/maplibre-gl.css";
import { osmStyle } from "./style";
import { circle } from "./PinPicker";

export type MapPlace = { name: string; category: string; lat: number; lng: number; note?: string | null };

/** Read-only map for a listing: an exact pin, or a ~300 m area circle, plus nearby places. */
export default function AreaMap({ lat, lng, exact, places }: { lat: number; lng: number; exact: boolean; places: MapPlace[] }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({ container: el.current, style: osmStyle, center: [lng, lat], zoom: exact ? 16 : 15, cooperativeGestures: true, attributionControl: { compact: true } });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    if (exact) new maplibregl.Marker({ color: "#1D8A79" }).setLngLat([lng, lat]).addTo(m);
    else m.on("load", () => {
      m.addSource("a", { type: "geojson", data: { type: "FeatureCollection", features: [circle(lng, lat, 150)] } });
      m.addLayer({ id: "a-f", type: "fill", source: "a", paint: { "fill-color": "#2BB5A0", "fill-opacity": 0.22 } });
      m.addLayer({ id: "a-l", type: "line", source: "a", paint: { "line-color": "#1D8A79", "line-width": 2 } });
    });
    places.forEach((p) => {
      const dot = document.createElement("div");
      dot.className = "size-3.5 rounded-full border-2 border-white bg-accent shadow";
      dot.title = `${p.name}${p.note ? `: ${p.note}` : ""}`;
      new maplibregl.Marker({ element: dot }).setLngLat([p.lng, p.lat]).setPopup(new maplibregl.Popup({ offset: 10 }).setText(`${p.name}${p.note ? ` · ${p.note}` : ""}`)).addTo(m);
    });
    return () => m.remove();
  }, [lat, lng, exact, places]);
  return <div ref={el} className="h-72 w-full overflow-hidden rounded-card border border-line" role="application" aria-label={exact ? "Map showing the house" : "Map showing the approximate area"} />;
}
