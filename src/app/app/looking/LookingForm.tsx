"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { reverseArea } from "@/lib/geo";
import { cn } from "@/lib/utils";

const PinPicker = dynamic(() => import("@/components/map/PinPicker"), { ssr: false, loading: () => <div className="h-72 animate-pulse rounded-card bg-line" /> });
type Area = { name: string; lat: number; lng: number };
type Post = { id: string; budget_max: number | null; areas: Area[]; move_in: string | null; habits: Record<string, boolean>; bio: string | null; active: boolean };
const HABITS = [["non_smoker", "Non-smoker"], ["early_riser", "Early riser"], ["night_owl", "Night owl"], ["tidy", "Keeps things tidy"], ["cooks", "Likes to cook"], ["quiet", "Quiet at home"], ["has_pets", "Has pets"]] as const;
const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4";

/** Coordinates are rounded to about 100 m before saving, and shown to hosts only as a wide circle. */
const coarse = (n: number) => Math.round(n * 1000) / 1000;

export function LookingForm({ userId, post, defaults }: { userId: string; post: Post | null; defaults: { budget_max: number | null; habits: Record<string, boolean>; bio: string | null } | null }) {
  const [budget, setBudget] = useState(post?.budget_max ?? defaults?.budget_max ?? 10000);
  const [areas, setAreas] = useState<Area[]>(post?.areas ?? []);
  const [moveIn, setMoveIn] = useState(post?.move_in ?? "");
  const [habits, setHabits] = useState<Record<string, boolean>>(post?.habits ?? defaults?.habits ?? {});
  const [bio, setBio] = useState(post?.bio ?? defaults?.bio ?? "");
  const [active, setActive] = useState(post?.active ?? true);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");

  async function addArea() {
    if (!pin || areas.length >= 4) return;
    const r = await reverseArea(pin.lat, pin.lng);
    setAreas((a) => [...a, { name: r.area || "Pinned area", lat: coarse(pin.lat), lng: coarse(pin.lng) }]);
    setPin(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    const row = { user_id: userId, budget_max: budget, areas, move_in: moveIn || null, habits, bio: bio.slice(0, 280) || null, active };
    const supabase = createClient();
    const { error } = post ? await supabase.from("seeker_posts").update(row).eq("id", post.id) : await supabase.from("seeker_posts").insert(row);
    setState(error ? "error" : "done");
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <h1 className="text-3xl font-extrabold">Looking for a room</h1>
      <p className="mt-1 text-muted">Hosts who are looking for roommates can find you and invite you to their place. They only see approximate areas, never exact pins.</p>
      <form onSubmit={save} className="mt-6 space-y-5">
        <div><label htmlFor="b" className="text-sm font-bold">Budget per person: KES {budget.toLocaleString("en-KE")}</label><input id="b" type="range" min={3000} max={40000} step={500} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="h-11 w-full accent-[#1d8a79]" /></div>
        <div>
          <span className="text-sm font-bold">Preferred areas (up to 4)</span>
          <ul className="mt-2 flex flex-wrap gap-2">{areas.map((a, i) => <li key={i} className="inline-flex items-center gap-1 rounded-full bg-lavender/40 py-1 pl-3 text-sm font-semibold">{a.name}<button type="button" aria-label={`Remove ${a.name}`} onClick={() => setAreas(areas.filter((_, j) => j !== i))} className="grid size-9 place-items-center">×</button></li>)}</ul>
          {areas.length < 4 && <div className="mt-2"><PinPicker lat={pin?.lat ?? null} lng={pin?.lng ?? null} onChange={(lat, lng) => setPin({ lat, lng })} showApprox />
            <button type="button" disabled={!pin} onClick={addArea} className="mt-2 min-h-11 rounded-full border border-line bg-white px-5 text-sm font-bold disabled:opacity-50">Add this area</button></div>}
        </div>
        <div><label htmlFor="mi" className="text-sm font-bold">Move-in date</label><input id="mi" type="date" value={moveIn} onChange={(e) => setMoveIn(e.target.value)} className={field} /></div>
        <div><span className="text-sm font-bold" id="hl">Habits</span><div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-labelledby="hl">{HABITS.map(([k, l]) => <button key={k} type="button" aria-pressed={!!habits[k]} onClick={() => setHabits({ ...habits, [k]: !habits[k] })} className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold", habits[k] ? "border-primary-dark bg-primary-soft text-primary-dark" : "border-line bg-white")}>{l}</button>)}</div></div>
        <div><label htmlFor="bio" className="text-sm font-bold">A short bio</label><textarea id="bio" rows={3} maxLength={280} value={bio} onChange={(e) => setBio(e.target.value)} className={cn(field, "py-3")} /></div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-5 accent-[#1d8a79]" />Visible to hosts</label>
        <button disabled={state === "saving" || areas.length === 0} className="min-h-12 w-full rounded-full bg-primary-dark font-bold text-white disabled:opacity-60">{state === "saving" ? "Saving…" : "Save"}</button>
        {areas.length === 0 && <p className="text-sm text-muted">Add at least one area so hosts know where you want to live.</p>}
        <p role="status" className="text-center text-sm">{state === "done" && <span className="text-primary-dark">Saved. Hosts can now find you.</span>}{state === "error" && <span className="text-red-700">We could not save that. Please try again.</span>}</p>
      </form>
    </main>
  );
}
