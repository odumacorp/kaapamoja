"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { HOUSE, HOUSE_LABEL } from "@/lib/listing/types";
import { AREAS } from "@/lib/areas";
import { PLACES, defaultFilters, type Filters } from "@/lib/search/types";
import { cn } from "@/lib/utils";

const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-sm font-semibold", on ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white");
const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-3";

export function FilterSheet({ f, set, onClose, count }: { f: Filters; set: (p: Partial<Filters>) => void; onClose: () => void; count: number }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Filters" className="fixed inset-0 z-50 flex items-end bg-black/40 md:items-stretch md:justify-end" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full overflow-y-auto rounded-t-[24px] bg-background p-5 md:max-h-none md:w-[420px] md:rounded-none">
        <div className="flex items-center justify-between"><h2 className="text-2xl font-extrabold">Filters</h2><button type="button" aria-label="Close filters" onClick={onClose} className="grid size-11 place-items-center rounded-full bg-white"><X /></button></div>

        <div className="mt-4 space-y-5">
          <div>
            <label htmlFor="f-price" className="text-sm font-bold">Budget per person: {f.maxPrice ? `up to KES ${f.maxPrice.toLocaleString("en-KE")}` : "any"}</label>
            <input id="f-price" type="range" min={3000} max={40000} step={500} value={f.maxPrice ?? 40000} onChange={(e) => set({ maxPrice: Number(e.target.value) >= 40000 ? null : Number(e.target.value) })} className="h-11 w-full accent-[#1d8a79]" />
          </div>
          <div><label htmlFor="f-area" className="text-sm font-bold">Area</label>
            <select id="f-area" className={field} value={f.area ?? ""} onChange={(e) => set({ area: e.target.value || null })}><option value="">Anywhere</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div>
            <label htmlFor="f-near" className="text-sm font-bold">Distance from a place</label>
            <select id="f-near" className={field} value={f.near && f.near.label !== "Near me" ? f.near.label : ""} onChange={(e) => { const p = PLACES.find((x) => x.label === e.target.value); set(p ? { near: { label: p.label, lat: p.lat, lng: p.lng, radiusKm: f.near?.radiusKm ?? 5 }, sort: "closest" } : { near: null }); }}>
              <option value="">Not set</option>{PLACES.map((p) => <option key={p.label}>{p.label}</option>)}
            </select>
            {f.near && <><label htmlFor="f-rad" className="mt-2 block text-sm">Within {f.near.radiusKm} km of {f.near.label}</label><input id="f-rad" type="range" min={1} max={20} value={f.near.radiusKm} onChange={(e) => set({ near: { ...f.near!, radiusKm: Number(e.target.value) } })} className="h-11 w-full accent-[#1d8a79]" /></>}
          </div>
          <div><span className="text-sm font-bold" id="f-g">Gender preference</span>
            <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="f-g">{([[null, "Any"], ["women", "Women only"], ["men", "Men only"]] as const).map(([v, l]) => <button key={l} type="button" role="radio" aria-checked={f.gender === v} onClick={() => set({ gender: v })} className={chip(f.gender === v)}>{l}</button>)}</div></div>
          <div><span className="text-sm font-bold" id="f-o">Open spots</span>
            <div className="mt-1.5 flex gap-2" role="radiogroup" aria-labelledby="f-o">{[null, 1, 2, 3].map((n) => <button key={String(n)} type="button" role="radio" aria-checked={f.minOpen === n} onClick={() => set({ minOpen: n })} className={chip(f.minOpen === n)}>{n ? `${n}+` : "Any"}</button>)}</div></div>
          <div><span className="text-sm font-bold" id="f-h">House type</span>
            <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-labelledby="f-h">{HOUSE.map((h) => <button key={h} type="button" aria-pressed={f.house.includes(h)} onClick={() => set({ house: f.house.includes(h) ? f.house.filter((x) => x !== h) : [...f.house, h] })} className={chip(f.house.includes(h))}>{HOUSE_LABEL[h]}</button>)}</div></div>
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-sm font-bold" id="f-f">Furnished</span><div className="mt-1.5 flex gap-2" role="radiogroup" aria-labelledby="f-f">{([[null, "Any"], [true, "Yes"]] as const).map(([v, l]) => <button key={l} type="button" role="radio" aria-checked={f.furnished === v} onClick={() => set({ furnished: v })} className={chip(f.furnished === v)}>{l}</button>)}</div></div>
            <div><label htmlFor="f-m" className="text-sm font-bold">Move in by</label><input id="f-m" type="date" className={field} value={f.moveIn ?? ""} onChange={(e) => set({ moveIn: e.target.value || null })} /></div>
          </div>
          <div><span className="text-sm font-bold" id="f-r">Rules and trust</span>
            <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-labelledby="f-r">
              <button type="button" aria-pressed={f.noSmoking} onClick={() => set({ noSmoking: !f.noSmoking })} className={chip(f.noSmoking)}>No smoking</button>
              <button type="button" aria-pressed={f.petsOk} onClick={() => set({ petsOk: !f.petsOk })} className={chip(f.petsOk)}>Pets OK</button>
              <button type="button" aria-pressed={f.verified} onClick={() => set({ verified: !f.verified })} className={chip(f.verified)}>Verified only</button>
            </div></div>
        </div>

        <div className="sticky bottom-0 -mx-5 mt-6 flex gap-3 border-t border-line bg-background px-5 py-3">
          <button type="button" onClick={() => set({ ...defaultFilters, q: f.q, bbox: f.bbox })} className="min-h-12 rounded-full border border-line bg-white px-5 font-bold">Clear</button>
          <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-full bg-primary-dark font-bold text-white">Show {count} room{count === 1 ? "" : "s"}</button>
        </div>
      </div>
    </div>
  );
}
