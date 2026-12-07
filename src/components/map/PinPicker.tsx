"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "./worker";
import "maplibre-gl/dist/maplibre-gl.css";
import { NAIROBI } from "@/lib/geo";
import { osmStyle } from "./style";

/** Click or drag the pin to set the exact location. Optionally shows the ~300 m public area circle. */
export default function PinPicker({
  lat, lng, onChange, showApprox,
}: { lat: number | null; lng: number | null; onChange: (lat: number, lng: number) => void; showApprox: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; });

  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({ container: el.current, style: osmStyle, center: lng != null && lat != null ? [lng, lat] : NAIROBI, zoom: lat != null ? 15 : 11, attributionControl: { compact: true } });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("click", (e) => cb.current(e.lngLat.lat, e.lngLat.lng));
    m.on("load", () => {
      m.addSource("approx", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "approx-fill", type: "fill", source: "approx", paint: { "fill-color": "#2BB5A0", "fill-opacity": 0.2 } });
      m.addLayer({ id: "approx-line", type: "line", source: "approx", paint: { "line-color": "#1D8A79", "line-width": 2, "line-dasharray": [2, 2] } });
    });
    map.current = m;
    return () => { m.remove(); map.current = null; marker.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || lat == null || lng == null) return;
    if (!marker.current) {
      marker.current = new maplibregl.Marker({ draggable: true, color: "#1D8A79" }).setLngLat([lng, lat]).addTo(m);
      marker.current.on("dragend", () => { const p = marker.current!.getLngLat(); cb.current(p.lat, p.lng); });
    } else marker.current.setLngLat([lng, lat]);
    m.easeTo({ center: [lng, lat], zoom: Math.max(m.getZoom(), 15), duration: 400 });
  }, [lat, lng]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      const src = m.getSource("approx") as maplibregl.GeoJSONSource | undefined;
      if (!src) return;
      src.setData({ type: "FeatureCollection", features: showApprox && lat != null && lng != null ? [circle(lng, lat, 150)] : [] });
    };
    if (m.isStyleLoaded()) apply(); else m.once("load", apply);
  }, [showApprox, lat, lng]);

  return <div ref={el} className="h-72 w-full overflow-hidden rounded-card border border-line" role="application" aria-label="Map: click or drag the pin to set the location" />;
}

export function circle(lng: number, lat: number, radiusM: number): GeoJSON.Feature<GeoJSON.Polygon> {
  const pts: [number, number][] = [];
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * 2 * Math.PI;
    pts.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [pts] } };
}
