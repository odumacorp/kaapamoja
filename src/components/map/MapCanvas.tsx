"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "./worker";
import "maplibre-gl/dist/maplibre-gl.css";
import { NAIROBI } from "@/lib/geo";
import { formatKESShort } from "@/lib/utils";
import type { Result } from "@/lib/search/types";
import { osmStyle } from "./style";
import { circle } from "./PinPicker";

export type SeekerCircle = { id: string; lat: number; lng: number; label: string };

type Props = {
  listings: Result[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Fired after the user moves the map by hand (not when we move it ourselves). */
  onUserMove: (bounds: [number, number, number, number]) => void;
  fitKey: string;
  userLoc: { lat: number; lng: number } | null;
  seekers: SeekerCircle[];
  zone: GeoJSON.Polygon | null;
  tilt: boolean;
  mapRef: React.MutableRefObject<maplibregl.Map | null>;
};

const pillClass = (boosted: boolean, selected: boolean) =>
  `flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-xs font-extrabold shadow-lg ring-2 transition-transform ${
    selected ? "bg-primary-dark text-white ring-white scale-110 pin-bounce" : boosted ? "bg-accent text-foreground ring-white" : "bg-white text-foreground ring-white hover:scale-105"
  }`;

export default function MapCanvas({ listings, selectedId, onSelect, onUserMove, fitKey, userLoc, seekers, zone, tilt, mapRef }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, { marker: maplibregl.Marker; node: HTMLElement }>());
  const latest = useRef({ listings, selectedId, onSelect, onUserMove });
  useEffect(() => { latest.current = { listings, selectedId, onSelect, onUserMove }; });
  const programmatic = useRef(true);

  // Create the map once.
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({ container: el.current, style: osmStyle, center: NAIROBI, zoom: 11, attributionControl: { compact: true } });
    mapRef.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");

    m.on("load", () => {
      m.addSource("listings", { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: true, clusterRadius: 48, clusterMaxZoom: 14 });
      // Invisible layer: needed so the clustered source keeps loading. Pins themselves are HTML markers.
      m.addLayer({ id: "listings-hit", type: "circle", source: "listings", paint: { "circle-radius": 1, "circle-opacity": 0 } });
      // Each listing is a point with a soft circle around it: the circle is the area it is in.
      m.addSource("areas", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "area-fill", type: "fill", source: "areas", paint: { "fill-color": "#2BB5A0", "fill-opacity": ["case", ["==", ["get", "id"], latest.current.selectedId ?? ""], 0.3, 0.14] } });
      m.addLayer({ id: "area-line", type: "line", source: "areas", paint: { "line-color": "#1D8A79", "line-width": ["case", ["==", ["get", "id"], latest.current.selectedId ?? ""], 3, 1.5], "line-opacity": 0.8 } });
      m.addSource("points", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "listing-dots", type: "circle", source: "points", paint: { "circle-radius": ["case", ["==", ["get", "id"], latest.current.selectedId ?? ""], 10, 7], "circle-color": ["case", ["==", ["get", "boosted"], true], "#FFB38A", "#1D8A79"], "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } });
      m.addSource("seekers", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "seekers-fill", type: "fill", source: "seekers", paint: { "fill-color": "#C7B8F5", "fill-opacity": 0.35 } });
      m.addLayer({ id: "seekers-line", type: "line", source: "seekers", paint: { "line-color": "#8a73e6", "line-width": 1.5 } });
      m.addSource("zone", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "zone-fill", type: "fill", source: "zone", paint: { "fill-color": "#2BB5A0", "fill-opacity": 0.12 } });
      m.addLayer({ id: "zone-line", type: "line", source: "zone", paint: { "line-color": "#1D8A79", "line-width": 2.5, "line-dasharray": [2, 1] } });
      safeSync();
    });

    const sync = () => {
      if (!m.getSource("listings") || !m.isSourceLoaded("listings")) return;
      const seen = new Set<string>();
      for (const f of m.querySourceFeatures("listings")) {
        const p = f.properties as Record<string, unknown>;
        const [lng, lat] = (f.geometry as GeoJSON.Point).coordinates;
        const isCluster = Boolean(p.cluster);
        const id = isCluster ? `c${p.cluster_id}` : String(p.id);
        if (seen.has(id)) continue;
        seen.add(id);
        let entry = markers.current.get(id);
        if (!entry) {
          const node = document.createElement("button");
          node.type = "button";
          if (isCluster) {
            const n = Number(p.point_count);
            node.className = "grid size-11 place-items-center rounded-full bg-primary-dark text-sm font-extrabold text-white shadow-lg ring-4 ring-primary/30";
            node.textContent = String(n);
            node.setAttribute("aria-label", `${n} rooms, zoom in`);
            node.onclick = async (e) => {
              e.stopPropagation();
              const z = await (m.getSource("listings") as maplibregl.GeoJSONSource).getClusterExpansionZoom(Number(p.cluster_id));
              programmatic.current = true;
              m.easeTo({ center: [lng, lat], zoom: z + 0.5 });
            };
          } else {
            node.onclick = (e) => { e.stopPropagation(); latest.current.onSelect(id); };
          }
          entry = { marker: new maplibregl.Marker({ element: node }).setLngLat([lng, lat]).addTo(m), node };
          markers.current.set(id, entry);
        }
        if (!isCluster) {
          const selected = latest.current.selectedId === id;
          entry.node.className = pillClass(Boolean(p.boosted), selected);
          entry.node.textContent = String(p.label);
          entry.node.setAttribute("aria-label", `${p.label} per person, ${p.area}${p.boosted ? ", featured" : ""}`);
          entry.node.style.zIndex = selected ? "5" : p.boosted ? "2" : "1";
        }
      }
      for (const [id, e] of markers.current) if (!seen.has(id)) { e.marker.remove(); markers.current.delete(id); }
    };
    (m as unknown as { _sync: () => void })._sync = sync;
    // The source only exists after the map's "load" event, so check before asking about it.
    const ready = () => Boolean(m.getSource("listings")) && m.isSourceLoaded("listings");
    const safeSync = () => { try { if (ready()) sync(); } catch (err) { console.warn("Map labels could not be drawn", err); } };
    m.on("render", safeSync);
    m.on("idle", safeSync);
    m.on("moveend", safeSync);

    m.on("movestart", (e) => { programmatic.current = !(e as { originalEvent?: unknown }).originalEvent; });
    m.on("moveend", () => {
      if (programmatic.current) return;
      const b = m.getBounds();
      latest.current.onUserMove([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
    });
    m.on("click", (e) => {
      const hit = m.getLayer("listing-dots") ? m.queryRenderedFeatures(e.point, { layers: ["listing-dots"] })[0] : undefined;
      latest.current.onSelect(hit ? String(hit.properties?.id) : null);
    });
    m.on("mousemove", (e) => { if (m.getLayer("listing-dots")) m.getCanvas().style.cursor = m.queryRenderedFeatures(e.point, { layers: ["listing-dots"] }).length ? "pointer" : ""; });

    const live = markers.current;
    return () => { live.forEach((e) => e.marker.remove()); live.clear(); m.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push listings into the clustered source.
  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const apply = () => {
      (m.getSource("listings") as maplibregl.GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: listings.map((l) => ({ type: "Feature", geometry: { type: "Point", coordinates: [l.lng, l.lat] }, properties: { id: l.id, label: formatKESShort(l.price_from), boosted: l.boosted, area: l.area ?? "" } })),
      });
      (m.getSource("areas") as maplibregl.GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: listings.map((l) => ({ ...circle(l.lng, l.lat, 350), properties: { id: l.id } })),
      });
      (m.getSource("points") as maplibregl.GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: listings.map((l) => ({ type: "Feature", geometry: { type: "Point", coordinates: [l.lng, l.lat] }, properties: { id: l.id, boosted: l.boosted } })),
      });
    };
    if (m.getSource("listings")) apply(); else m.once("load", apply);
  }, [listings, mapRef]);

  // Re-style pins when the selection changes, and bring the selected one into view.
  useEffect(() => {
    const m = mapRef.current as (maplibregl.Map & { _sync?: () => void }) | null;
    m?._sync?.();
    if (m?.getLayer("listing-dots")) {
      const is: maplibregl.ExpressionSpecification = ["==", ["get", "id"], selectedId ?? ""];
      m.setPaintProperty("listing-dots", "circle-radius", ["case", is, 10, 7]);
      m.setPaintProperty("area-fill", "fill-opacity", ["case", is, 0.3, 0.14]);
      m.setPaintProperty("area-line", "line-width", ["case", is, 3, 1.5]);
    }
    const l = listings.find((x) => x.id === selectedId);
    if (m && l) { programmatic.current = true; m.easeTo({ center: [l.lng, l.lat], zoom: Math.max(m.getZoom(), 14), duration: 450 }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Fit to results when the search itself changes (not on every pan).
  useEffect(() => {
    const m = mapRef.current;
    if (!m || listings.length === 0) return;
    const go = () => {
      const b = new maplibregl.LngLatBounds();
      listings.forEach((l) => b.extend([l.lng, l.lat]));
      programmatic.current = true;
      m.fitBounds(b, { padding: { top: 90, bottom: 190, left: 50, right: 50 }, maxZoom: 15, duration: 600 });
    };
    if (m.isStyleLoaded()) go(); else m.once("load", go);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  useEffect(() => {
    const m = mapRef.current;
    if (!m || !userLoc) return;
    const mk = new maplibregl.Marker({ color: "#8EC9F5", scale: 0.8 }).setLngLat([userLoc.lng, userLoc.lat]).addTo(m);
    programmatic.current = true;
    m.easeTo({ center: [userLoc.lng, userLoc.lat], zoom: 14 });
    return () => { mk.remove(); };
  }, [userLoc, mapRef]);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const apply = () => (m.getSource("seekers") as maplibregl.GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: seekers.map((s) => circle(s.lng, s.lat, 450)) });
    if (m.getSource("seekers")) apply(); else m.once("load", apply);
  }, [seekers, mapRef]);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const apply = () => (m.getSource("zone") as maplibregl.GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: zone ? [{ type: "Feature", properties: {}, geometry: zone }] : [] });
    if (m.getSource("zone")) apply(); else m.once("load", apply);
  }, [zone, mapRef]);

  // Tilt the map and raise buildings. Building shapes come from OpenFreeMap vector tiles (OpenStreetMap data).
  const firstTilt = useRef(true);
  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    // Skip the first run so the opening animation does not cancel the fit to results.
    if (firstTilt.current) { firstTilt.current = false; if (!tilt) return; }
    const apply = () => {
      if (tilt) {
        if (!m.getSource("ofm")) m.addSource("ofm", { type: "vector", url: "https://tiles.openfreemap.org/planet" });
        if (!m.getLayer("buildings-3d")) {
          m.addLayer({
            id: "buildings-3d", type: "fill-extrusion", source: "ofm", "source-layer": "building", minzoom: 14,
            paint: { "fill-extrusion-color": "#e4dfd3", "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0], "fill-extrusion-opacity": 0.85 },
          }, "seekers-fill");
        }
      } else if (m.getLayer("buildings-3d")) {
        m.removeLayer("buildings-3d");
        m.removeSource("ofm");
      }
      programmatic.current = true;
      m.easeTo({ pitch: tilt ? 60 : 0, bearing: tilt ? -20 : 0, zoom: tilt ? Math.max(m.getZoom(), 15) : m.getZoom(), duration: 600 });
    };
    if (m.isStyleLoaded()) apply(); else m.once("load", apply);
  }, [tilt, mapRef]);

  return <div ref={el} className="size-full" role="application" aria-label="Map of rooms. Prices are per person per month." />;
}
