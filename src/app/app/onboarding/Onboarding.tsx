"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LandlordScene, PickScene, SearchScene, SplitScene } from "@/components/illustrations/Scenes";
import { createClient } from "@/lib/supabase/client";
import { AREAS, HOUSE_TYPES } from "@/lib/areas";
import { appHref } from "@/config/brand";
import { cn } from "@/lib/utils";

type Role = "seeker" | "host" | "landlord";
const roles: { id: Role; title: string; body: string; art: React.ReactNode }[] = [
  { id: "seeker", title: "I need a room", body: "Find a place and people to share with.", art: <SearchScene /> },
  { id: "host", title: "I have a place to share", body: "Find roommates for a home you live in or rent.", art: <PickScene /> },
  { id: "landlord", title: "I am a landlord or agent", body: "Advertise vacant units to people searching.", art: <LandlordScene /> },
];
const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-sm font-semibold", on ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white");

export function Onboarding() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("next") ?? appHref("/map");
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : appHref("/map");

  const [step, setStep] = useState(0);
  const [role, setRole] = useState<Role>("seeker");
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState(10000);
  const [house, setHouse] = useState<string>("2br");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function finish() {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return router.replace(appHref("/sign-in"));
    const { error: err } = await supabase.from("profiles").update({
      role,
      active_mode: role === "host" ? "host" : "seeker",
      home_area: area || null,
      budget_max: role === "landlord" ? null : budget,
      property_type: role === "landlord" ? house : null,
      onboarded: true,
    }).eq("id", data.user.id);
    setBusy(false);
    if (err) return setError("We could not save that. Please try again.");
    router.replace(role === "landlord" ? appHref("/landlord/signup") : next);
  }

  const lastStep = step === 2;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 py-8">
      <div className="flex gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1} aria-label="Step">
        {[0, 1, 2].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-primary-dark" : "bg-line")} />)}
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} className="flex-1 pt-6">
          {step === 0 && (
            <>
              <h1 className="text-3xl font-extrabold">What brings you here?</h1>
              <p className="mt-1 text-muted">You can switch between host and seeker later from your profile.</p>
              <div className="mt-5 space-y-3" role="radiogroup" aria-label="Your role">
                {roles.map((r) => (
                  <button key={r.id} type="button" role="radio" aria-checked={role === r.id} onClick={() => setRole(r.id)}
                    className={cn("flex min-h-24 w-full items-center gap-3 rounded-card border-2 bg-white p-3 text-left shadow-soft", role === r.id ? "border-primary-dark" : "border-transparent")}>
                    <span className="w-24 shrink-0">{r.art}</span>
                    <span><span className="block font-bold">{r.title}</span><span className="text-sm text-muted">{r.body}</span></span>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <div className="mx-auto w-48"><SplitScene /></div>
              <h1 className="mt-4 text-3xl font-extrabold">{role === "landlord" ? "Where are your properties?" : "Which area suits you?"}</h1>
              <p className="mt-1 text-muted">Pick one to start. You can search anywhere later.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {AREAS.map((a) => <button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(a)} className={chip(area === a)}>{a}</button>)}
              </div>
            </>
          )}
          {step === 2 && role !== "landlord" && (
            <>
              <h1 className="text-3xl font-extrabold">What can you pay each month?</h1>
              <p className="mt-1 text-muted">Your share of the rent, per person.</p>
              <p className="mt-8 text-center font-display text-4xl font-extrabold text-primary-dark">KES {budget.toLocaleString("en-KE")}</p>
              <label htmlFor="budget" className="sr-only">Monthly budget</label>
              <input id="budget" type="range" min={3000} max={40000} step={500} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="mt-4 h-11 w-full accent-[#1d8a79]" />
            </>
          )}
          {step === 2 && role === "landlord" && (
            <>
              <h1 className="text-3xl font-extrabold">What do you usually rent out?</h1>
              <div className="mt-5 flex flex-wrap gap-2">
                {HOUSE_TYPES.map((h) => <button key={h.value} type="button" aria-pressed={house === h.value} onClick={() => setHouse(h.value)} className={chip(house === h.value)}>{h.label}</button>)}
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>

      {error && <p role="alert" className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="min-h-12 rounded-full border border-line bg-white px-6 font-bold">Back</button>}
        <button type="button" disabled={busy} onClick={() => (lastStep ? finish() : setStep(step + 1))} className="min-h-12 flex-1 rounded-full bg-primary-dark font-bold text-white disabled:opacity-60">
          {lastStep ? "Get started" : "Next"}
        </button>
      </div>
    </main>
  );
}
