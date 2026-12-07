"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Box } from "lucide-react";
import type { Room } from "@/lib/listing/types";
import { SHARE_COLORS } from "@/components/ui/Donut";
import { cn, formatKES } from "@/lib/utils";

const FloorPlan3D = dynamic(() => import("./FloorPlan3D"), { ssr: false, loading: () => <div className="size-full animate-pulse bg-line" /> });

/**
 * Rooms drawn from the sizes the host entered, coloured by who lives there, each with its share of the rent.
 * The list under the scene carries the same information, so it works without 3D, with a keyboard or a screen reader.
 */
export function FloorPlan({ rooms, shares }: { rooms: Room[]; shares: number[] }) {
  const [sel, setSel] = useState<number | null>(null);
  const [mode, setMode] = useState<"checking" | "3d" | "list">("checking");
  const total = shares.reduce((a, b) => a + b, 0) || 1;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const low = (nav.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency ?? 8) <= 2;
    setMode(reduce || low ? "list" : "3d");
  }, []);

  if (rooms.length === 0) return null;
  const labels = rooms.map((r, i) => `${r.name} · ${shares[i] != null ? formatKES(shares[i]) : ""}${r.occupant ? "" : " · Available"}`);
  const room = sel != null ? rooms[sel] : null;

  return (
    <section aria-labelledby="fp-h">
      <h2 id="fp-h" className="flex items-center gap-2 text-xl font-bold"><Box size={20} aria-hidden />Floor plan</h2>
      <p className="text-sm text-muted">Drag to rotate, pinch or scroll to zoom, tap a room for details. Rooms are coloured by who lives there; grey rooms are available.</p>
      {mode === "3d" && <div className="mt-3 h-[340px] overflow-hidden rounded-card border border-line"><FloorPlan3D rooms={rooms} labels={labels} selected={sel} onSelect={setSel} /></div>}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {rooms.map((r, i) => (
          <li key={i}>
            <button type="button" onClick={() => setSel(sel === i ? null : i)} aria-pressed={sel === i} className={cn("flex min-h-14 w-full items-center gap-3 rounded-2xl border p-3 text-left", sel === i ? "border-primary-dark bg-primary-soft" : "border-line bg-white")}>
              <span aria-hidden className="size-4 shrink-0 rounded-full" style={{ background: r.occupant ? SHARE_COLORS[i % SHARE_COLORS.length] : "#e5e7eb", border: r.occupant ? "none" : "2px dashed #9ca3af" }} />
              <span className="min-w-0 flex-1"><span className="block font-bold">{r.name}</span><span className="text-sm text-muted">{r.occupant ? r.occupant : "Available"}</span></span>
              <span className="text-right"><span className="block font-extrabold">{formatKES(shares[i] ?? 0)}</span><span className="text-xs text-muted">{(((shares[i] ?? 0) / total) * 100).toFixed(0)}% of rent</span></span>
            </button>
          </li>
        ))}
      </ul>
      {room && sel != null && (
        <div role="status" className="mt-3 rounded-card border border-line bg-white p-4 shadow-soft">
          <p className="text-lg font-extrabold">{room.name}</p>
          <p className="text-sm">{room.occupant ? `Lived in by ${room.occupant}` : "Available. This could be your room."}</p>
          <p className="mt-1 text-sm text-muted">About {room.w} × {room.d} m ({(room.w * room.d).toFixed(1)} m²) · {formatKES(shares[sel] ?? 0)} a month</p>
        </div>
      )}
    </section>
  );
}
