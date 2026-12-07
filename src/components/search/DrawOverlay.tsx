"use client";

import { useRef, useState } from "react";
import type * as maplibregl from "maplibre-gl";

/** Draw a zone on the map with a finger or mouse. Release to search inside it. */
export function DrawOverlay({ mapRef, onDone, onCancel }: { mapRef: React.MutableRefObject<maplibregl.Map | null>; onDone: (poly: GeoJSON.Polygon) => void; onCancel: () => void }) {
  const [pts, setPts] = useState<[number, number][]>([]);
  const drawing = useRef(false);

  const pos = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as [number, number]; };
  const finish = () => {
    drawing.current = false;
    const map = mapRef.current;
    if (!map || pts.length < 8) { setPts([]); return; }
    const ring = pts.map(([x, y]) => { const ll = map.unproject([x, y]); return [ll.lng, ll.lat] as [number, number]; });
    ring.push(ring[0]);
    onDone({ type: "Polygon", coordinates: [ring] });
  };

  return (
    <div className="absolute inset-0 z-20 cursor-crosshair touch-none bg-primary-dark/5"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; setPts([pos(e)]); }}
      onPointerMove={(e) => { if (!drawing.current) return; const at = pos(e); setPts((p) => [...p, at]); }}
      onPointerUp={finish}>
      <svg className="size-full" aria-hidden>
        <polygon points={pts.map((p) => p.join(",")).join(" ")} fill="rgba(43,181,160,.2)" stroke="#1D8A79" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <div className="absolute inset-x-0 top-20 flex justify-center gap-2 px-4">
        <p className="rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-lift" role="status">Draw around the area you want, then lift your finger.</p>
        <button type="button" onClick={(e) => { e.stopPropagation(); onCancel(); }} onPointerDown={(e) => e.stopPropagation()} className="min-h-11 rounded-full bg-white px-4 text-sm font-bold shadow-lift">Cancel</button>
      </div>
    </div>
  );
}
