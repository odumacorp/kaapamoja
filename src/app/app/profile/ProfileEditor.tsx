"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AREAS } from "@/lib/areas";
import { appHref } from "@/config/brand";
import { cn } from "@/lib/utils";

type Profile = {
  id: string; gender: string | null; role: string; active_mode: "seeker" | "host"; first_name: string | null; age_range: string | null;
  occupation: string | null; campus: string | null; bio: string | null; home_area: string | null; budget_max: number | null;
  habits: Record<string, boolean>; phone_verified: boolean; id_verified: boolean; landlord_verified: boolean;
};

const HABITS = [["non_smoker", "Non-smoker"], ["early_riser", "Early riser"], ["night_owl", "Night owl"], ["tidy", "Keeps things tidy"], ["cooks", "Likes to cook"], ["quiet", "Quiet at home"], ["has_pets", "Has pets"]] as const;
const AGES = ["18-24", "25-30", "31-40", "41+"];
const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-base";

export function ProfileEditor({ profile, email }: { profile: Profile; email: string | null }) {
  const router = useRouter();
  const [p, setP] = useState(profile);
  const [saved, setSaved] = useState<"idle" | "saving" | "done" | "error">("idle");
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));

  async function save() {
    setSaved("saving");
    const { error } = await createClient().from("profiles").update({
      first_name: p.first_name?.trim() || null, gender: p.gender, age_range: p.age_range, occupation: p.occupation, campus: p.campus,
      bio: p.bio?.slice(0, 280) || null, home_area: p.home_area, budget_max: p.budget_max, habits: p.habits, active_mode: p.active_mode,
    }).eq("id", p.id);
    setSaved(error ? "error" : "done");
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  const badges = [p.phone_verified && "Phone verified", p.id_verified && "ID verified", p.landlord_verified && "Verified landlord"].filter(Boolean) as string[];

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <h1 className="text-3xl font-extrabold">Your profile</h1>
      <p className="mt-1 text-muted">{email ?? "Signed in with your phone"}</p>
      {badges.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {badges.map((b) => <li key={b} className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary-dark"><BadgeCheck size={14} aria-hidden />{b}</li>)}
        </ul>
      )}

      <div role="group" aria-label="I am currently" className="mt-6 grid grid-cols-2 rounded-full border border-line bg-white p-1">
        {(["seeker", "host"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={p.active_mode === m} onClick={() => set("active_mode", m)}
            className={cn("min-h-11 rounded-full text-sm font-bold", p.active_mode === m ? "bg-primary-dark text-white" : "text-muted")}>
            {m === "seeker" ? "Looking for a room" : "Hosting a place"}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        <div><label htmlFor="fn" className="text-sm font-bold">First name</label><input id="fn" className={field} value={p.first_name ?? ""} onChange={(e) => set("first_name", e.target.value)} /></div>
        <div>
          <span className="text-sm font-bold" id="age-l">Age range</span>
          <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="age-l">
            {AGES.map((a) => <button key={a} type="button" role="radio" aria-checked={p.age_range === a} onClick={() => set("age_range", a)} className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold", p.age_range === a ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white")}>{a}</button>)}
          </div>
        </div>
        <div>
          <span className="text-sm font-bold" id="gen-l">Gender (used for gender-preference matching)</span>
          <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="gen-l">
            {([["woman", "Woman"], ["man", "Man"], ["other", "Prefer not to say"]] as const).map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={p.gender === v} onClick={() => set("gender", v)} className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold", p.gender === v ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white")}>{l}</button>)}
          </div>
        </div>
        <div><label htmlFor="occ" className="text-sm font-bold">Occupation</label><input id="occ" className={field} value={p.occupation ?? ""} onChange={(e) => set("occupation", e.target.value)} /></div>
        <div><label htmlFor="campus" className="text-sm font-bold">Campus (if you study)</label><input id="campus" className={field} value={p.campus ?? ""} onChange={(e) => set("campus", e.target.value)} /></div>
        <div>
          <label htmlFor="area" className="text-sm font-bold">Preferred area</label>
          <select id="area" className={field} value={p.home_area ?? ""} onChange={(e) => set("home_area", e.target.value)}>
            <option value="">Anywhere</option>
            {AREAS.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="budget" className="text-sm font-bold">Budget per person (KES)</label>
          <input id="budget" type="number" inputMode="numeric" className={field} value={p.budget_max ?? ""} onChange={(e) => set("budget_max", e.target.value ? Number(e.target.value) : null)} />
        </div>
        <div>
          <span className="text-sm font-bold" id="hab-l">Habits</span>
          <div className="mt-1.5 flex flex-wrap gap-2" aria-labelledby="hab-l" role="group">
            {HABITS.map(([k, label]) => (
              <button key={k} type="button" aria-pressed={!!p.habits?.[k]} onClick={() => set("habits", { ...p.habits, [k]: !p.habits?.[k] })}
                className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold", p.habits?.[k] ? "border-primary-dark bg-primary-soft text-primary-dark" : "border-line bg-white")}>{label}</button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="bio" className="text-sm font-bold">A short bio</label>
          <textarea id="bio" rows={3} maxLength={280} className={cn(field, "py-3")} value={p.bio ?? ""} onChange={(e) => set("bio", e.target.value)} />
          <p className="text-right text-xs text-muted">{(p.bio ?? "").length}/280</p>
        </div>
      </div>

      <button type="button" onClick={save} disabled={saved === "saving"} className="mt-6 min-h-12 w-full rounded-full bg-primary-dark font-bold text-white disabled:opacity-60">
        {saved === "saving" ? "Saving…" : "Save profile"}
      </button>
      <p role="status" className="mt-2 min-h-6 text-center text-sm">
        {saved === "done" && <span className="text-primary-dark">Saved.</span>}
        {saved === "error" && <span className="text-red-700">We could not save. Please try again.</span>}
      </p>

      <div className="mt-6 flex flex-wrap gap-x-6 border-t border-line pt-4">
        <Link href={appHref("/looking")} className="flex min-h-11 items-center text-sm font-semibold text-primary-dark">Looking for a room post</Link>
        <Link href={appHref("/post/manage")} className="flex min-h-11 items-center text-sm font-semibold text-primary-dark">My listings</Link>
        <Link href={appHref("/about")} className="flex min-h-11 items-center text-sm font-semibold text-primary-dark">About Kaa Pamoja</Link>
        <button type="button" onClick={signOut} className="min-h-11 text-sm font-semibold text-muted">Sign out</button>
      </div>
    </main>
  );
}
