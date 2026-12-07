"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "@/components/map/worker";
import "maplibre-gl/dist/maplibre-gl.css";
import { createClient } from "@/lib/supabase/client";
import { osmStyle } from "@/components/map/style";
import { NAIROBI } from "@/lib/geo";

/** Density of listings (teal) and seekers (lavender) so staff can see where supply and demand sit. */
export function HeatMap() {
  const el = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({ container: el.current, style: osmStyle, center: NAIROBI, zoom: 9.5, cooperativeGestures: true });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", async () => {
      const { data, error } = await createClient().rpc("admin_heat_points");
      if (error) return setError("Could not load map points.");
      for (const kind of ["listing", "seeker"] as const) {
        m.addSource(kind, { type: "geojson", data: { type: "FeatureCollection", features: (data ?? []).filter((p: { kind: string }) => p.kind === kind).map((p: { lat: number; lng: number }) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })) } });
        const c = kind === "listing" ? "43,181,160" : "138,115,230";
        m.addLayer({ id: `${kind}-heat`, type: "heatmap", source: kind, paint: { "heatmap-radius": 28, "heatmap-intensity": 1.2, "heatmap-opacity": 0.75, "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, `rgba(${c},0)`, 0.4, `rgba(${c},0.45)`, 1, `rgba(${c},0.95)`] } });
      }
    });
    return () => m.remove();
  }, []);

  return (
    <div className="mt-3">
      <div ref={el} className="h-80 w-full overflow-hidden rounded-card border border-line" role="application" aria-label="Heat map of listings and seekers" />
      <p className="mt-2 flex gap-4 text-xs text-muted"><span><span className="mr-1 inline-block size-3 rounded-full bg-primary align-middle" />Listings</span><span><span className="mr-1 inline-block size-3 rounded-full bg-[#8a73e6] align-middle" />Seekers</span></p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
