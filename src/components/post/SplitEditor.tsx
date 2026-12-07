"use client";

import { Donut, SHARE_COLORS } from "@/components/ui/Donut";
import { computeShares, percentOf, rebalancePercents } from "@/lib/listing/split";
import { SPLITS, type Draft } from "@/lib/listing/types";
import { cn, formatKES } from "@/lib/utils";

const input = "min-h-11 w-24 rounded-xl border border-line bg-white px-3 text-right font-bold";

export function SplitEditor({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const shares = computeShares(d.total_rent, d.split, d.rooms);
  const pcts = percentOf(shares);
  const upd = (i: number, patch: Partial<Draft["rooms"][number]>) => set({ rooms: d.rooms.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const utilTotal = Object.values(d.utilities).reduce((a, u) => a + (u.included ? 0 : u.amount || 0), 0);

  return (
    <div>
      <div role="radiogroup" aria-label="Split method" className="flex flex-wrap gap-2">
        {SPLITS.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={d.split === v} onClick={() => set({ split: v })}
            className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold", d.split === v ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white")}>{l}</button>
        ))}
      </div>
      <div className="mt-5 grid items-center gap-5 sm:grid-cols-[180px_1fr]">
        <div className="mx-auto size-44"><Donut values={shares.length ? shares : [1]} label="Rent split" centre="100%" /></div>
        <ul className="space-y-2">
          {d.rooms.map((r, i) => (
            <li key={i} className="flex items-center gap-2 rounded-2xl bg-background p-2">
              <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: SHARE_COLORS[i % SHARE_COLORS.length] }} />
              <label className="sr-only" htmlFor={`rn${i}`}>Room {i + 1} name</label>
              <input id={`rn${i}`} value={r.name} onChange={(e) => upd(i, { name: e.target.value })} className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-sm font-semibold" />
              {d.split === "by_room" && (<><label className="sr-only" htmlFor={`rw${i}`}>Weight</label><input id={`rw${i}`} type="number" step={0.1} min={0.5} max={3} value={r.weight} onChange={(e) => upd(i, { weight: Number(e.target.value) })} className={cn(input, "w-16")} /></>)}
              {d.split === "percent" && (<><label className="sr-only" htmlFor={`rp${i}`}>Percent</label><input id={`rp${i}`} type="number" min={0} max={100} value={r.percent} onChange={(e) => set({ rooms: rebalancePercents(d.rooms, i, Number(e.target.value)) })} className={cn(input, "w-16")} /><span className="text-sm">%</span></>)}
              {d.split === "fixed" && (<><label className="sr-only" htmlFor={`rf${i}`}>Amount</label><input id={`rf${i}`} type="number" min={0} step={500} value={r.fixed || ""} onChange={(e) => upd(i, { fixed: Number(e.target.value) })} className={input} /></>)}
              <span className="w-24 text-right text-sm font-extrabold" aria-live="polite">{shares[i] != null ? formatKES(shares[i]) : ""}<span className="block text-[11px] font-medium text-muted">{pcts[i] ? pcts[i].toFixed(0) : 0}%</span></span>
            </li>
          ))}
        </ul>
      </div>
      <details className="mt-4 rounded-2xl border border-line bg-background p-3">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold">Room sizes and who lives where (for the 3D floor plan)</summary>
        <ul className="mt-2 space-y-2">
          {d.rooms.map((r, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 text-sm">
              <span className="min-w-0"><label className="sr-only" htmlFor={`occ${i}`}>{r.name} lived in by</label><input id={`occ${i}`} placeholder={`${r.name}: who lives here? (blank = available)`} value={r.occupant ?? ""} onChange={(e) => upd(i, { occupant: e.target.value || null })} className="min-h-11 w-full rounded-xl border border-line bg-white px-3" /></span>
              <label className="flex items-center gap-1"><span className="sr-only">{r.name} width in metres</span><input type="number" step={0.1} min={1.5} max={8} value={r.w} onChange={(e) => upd(i, { w: Number(e.target.value) })} className="min-h-11 w-16 rounded-xl border border-line bg-white px-2 text-right" />m</label>
              <label className="flex items-center gap-1">×<span className="sr-only">{r.name} depth in metres</span><input type="number" step={0.1} min={1.5} max={8} value={r.d} onChange={(e) => upd(i, { d: Number(e.target.value) })} className="min-h-11 w-16 rounded-xl border border-line bg-white px-2 text-right" />m</label>
            </li>
          ))}
        </ul>
      </details>
      <p className="mt-3 rounded-2xl bg-primary-soft px-4 py-2 text-sm font-semibold text-primary-dark">Total always adds up to 100% · {formatKES(shares.reduce((a, b) => a + b, 0))}</p>
      {d.split === "fixed" && <p className="mt-2 text-sm text-muted">If your amounts do not match the total rent, they are scaled so the split still adds up.</p>}
      <label className="mt-4 flex min-h-11 items-center gap-3 text-sm font-semibold">
        <input type="checkbox" checked={d.utilities_split_separately} onChange={(e) => set({ utilities_split_separately: e.target.checked })} className="size-5 accent-[#1d8a79]" />
        Split utilities separately{utilTotal > 0 && d.utilities_split_separately ? ` (about ${formatKES(utilTotal / Math.max(d.people_total, 1))} each)` : ""}
      </label>
    </div>
  );
}
