"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, BadgeCheck, MapPin, Send, UserRound } from "lucide-react";
import type * as maplibregl from "maplibre-gl";
import { Donut, SHARE_COLORS } from "@/components/ui/Donut";
import { FloorPlan } from "@/components/listing/FloorPlan";
import { LogoMark } from "@/components/brand/Logo";
import { BackHome } from "@/components/BackHome";
import { HOUSE_LABEL, SPLITS } from "@/lib/listing/types";
import { brand, appHref } from "@/config/brand";
import { cn, formatKES } from "@/lib/utils";
import { DEMO_LISTINGS, DEMO_SEEKERS, demoPriceFrom, personByName, sharesOf, toResult, type DemoListing, type DemoPerson } from "@/data/demo";
import { matchScore } from "@/lib/search/match";

const MapCanvas = dynamic(() => import("@/components/map/MapCanvas"), { ssr: false, loading: () => <div className="size-full animate-pulse bg-line" /> });
const AREAS = [...new Set(DEMO_LISTINGS.map((l) => l.area))];
const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-sm font-semibold", on ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white");

export function Demo() {
  const [budget, setBudget] = useState(40000);
  const [area, setArea] = useState<string | null>(null);
  const [gender, setGender] = useState<"any" | "women" | "men">("any");
  const [openId, setOpenId] = useState<string | null>(null);
  const [tilt, setTilt] = useState(false);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [me, setMe] = useState<DemoPerson | null>(null);

  function pickMe(p: DemoPerson | null) {
    setMe(p);
    if (p?.seeker) { setBudget(Math.min(60000, Math.max(10000, p.seeker.budget))); setGender(p.seeker.gender === "woman" ? "women" : "men"); setArea(null); }
  }
  const score = (l: DemoListing) => (me?.seeker ? matchScore(toResult(l), { budget_max: me.seeker.budget, gender: me.seeker.gender, habits: me.seeker.habitFlags, move_in: null }) : null);

  const shown = useMemo(() => DEMO_LISTINGS.filter((l) => demoPriceFrom(l) <= budget && (!area || l.area === area) && (gender === "any" || l.gender_pref === "any" || l.gender_pref === "mixed" || l.gender_pref === gender)), [budget, area, gender]);
  const open = DEMO_LISTINGS.find((l) => l.id === openId) ?? null;

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex min-h-11 items-center gap-2 font-display font-extrabold"><LogoMark size={28} />{brand.name}</Link>
          <span className="ml-auto rounded-full bg-accent px-3 py-1 text-xs font-extrabold">Demo</span>
        </div>
      </header>
      <div role="note" className="bg-primary-soft px-4 py-2 text-center text-sm">These are sample listings made up for this demo. Nothing is saved and no one is contacted.</div>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {!open && <BackHome fallback="/" className="mb-4" />}
        {open ? <Detail l={open} onBack={() => setOpenId(null)} match={score(open)} /> : (
          <>
            <h1 className="text-3xl font-extrabold">Try finding a room</h1>
            <p className="mt-1 text-muted">Set your budget and the area you like. The map and list update as you go. Tap a room to see how the rent is split and walk around the floor plan.</p>

            <section aria-label="Pick a person" className="mt-5 rounded-card border border-line bg-card p-4 shadow-soft">
              <h2 className="flex items-center gap-2 text-lg font-bold"><UserRound size={18} aria-hidden />Try it as someone looking for a room</h2>
              <p className="text-sm text-muted">Pick a sample person. Their budget and preferences are filled in, and each room shows how well it matches them.</p>
              <div role="group" aria-label="Sample people" className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-pressed={!me} onClick={() => pickMe(null)} className={chip(!me)}>Just browsing</button>
                {DEMO_SEEKERS.map((p) => <button key={p.name} type="button" aria-pressed={me?.name === p.name} onClick={() => pickMe(p)} className={chip(me?.name === p.name)}>{p.name} · {p.occupation}</button>)}
              </div>
              {me?.seeker && <p className="mt-3 text-sm"><b>{me.name}</b>, {me.age}. {me.bio} Budget {formatKES(me.seeker.budget)} a month.</p>}
            </section>

            <section aria-label="Filters" className="mt-4 space-y-4 rounded-card border border-line bg-card p-4 shadow-soft">
              <div>
                <label htmlFor="budget" className="flex justify-between text-sm font-bold"><span>Your budget per month</span><span>{formatKES(budget)}</span></label>
                <input id="budget" type="range" min={10000} max={60000} step={1000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="mt-2 h-11 w-full accent-[#1d8a79]" />
              </div>
              <div role="group" aria-label="Area" className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={!area} onClick={() => setArea(null)} className={chip(!area)}>All areas</button>
                {AREAS.map((a) => <button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(area === a ? null : a)} className={chip(area === a)}>{a}</button>)}
              </div>
              <div role="group" aria-label="Who you want to share with" className="flex flex-wrap gap-2">
                {([["any", "Anyone"], ["women", "Women only"], ["men", "Men only"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={gender === k} onClick={() => setGender(k)} className={chip(gender === k)}>{label}</button>)}
              </div>
            </section>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
              <section aria-label="Results">
                <p className="text-sm font-semibold text-muted" aria-live="polite">{shown.length} room{shown.length === 1 ? "" : "s"} match</p>
                <ul className="mt-2 space-y-3">
                  {shown.length === 0 && <li className="rounded-card border border-dashed border-line p-8 text-center text-muted">Nothing fits yet. Try a higher budget or another area.</li>}
                  {shown.map((l) => {
                    const r = toResult(l);
                    return (
                      <li key={l.id}>
                        <button type="button" onClick={() => setOpenId(l.id)} className="w-full rounded-card border border-line bg-card p-4 text-left shadow-soft transition-shadow hover:shadow-lift">
                          <p className="text-lg font-extrabold">{formatKES(r.price_from)} <span className="text-xs font-medium text-muted">per person</span></p>
                          <p className="font-semibold">{l.title}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted"><MapPin size={14} aria-hidden />{l.area} · {l.house ? HOUSE_LABEL[l.house] : ""} · {r.spots_open} of {r.people_total} spots open</p>
                          {score(l) && <span className="mr-2 mt-2 inline-flex rounded-full bg-lavender/40 px-2 py-0.5 text-xs font-extrabold" title={score(l)!.reasons.join(", ")}>{score(l)!.score}% match</span>}
                          {r.host_verified && <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-extrabold text-primary-dark"><BadgeCheck size={12} aria-hidden />Verified host</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section aria-label="Map" className="relative h-[420px] overflow-hidden rounded-card border border-line lg:sticky lg:top-4 lg:h-[560px]">
                <MapCanvas listings={shown.map(toResult)} selectedId={null} onSelect={(id) => id && setOpenId(id)} onUserMove={() => {}} fitKey={shown.map((l) => l.id).join(",")} userLoc={null} seekers={[]} zone={null} tilt={tilt} mapRef={mapRef} />
                <button type="button" aria-pressed={tilt} onClick={() => setTilt(!tilt)} className="absolute left-3 top-3 z-10 min-h-11 rounded-full bg-white px-4 text-sm font-bold shadow-lg">{tilt ? "Flat map" : "3D view"}</button>
              </section>
            </div>
          </>
        )}

        {!open && (
          <section aria-labelledby="ppl-h" className="mt-10">
            <h2 id="ppl-h" className="text-2xl font-extrabold">People looking for a room</h2>
            <p className="text-sm text-muted">Hosts can see who is searching nearby. Only first names and what people choose to share are shown.</p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DEMO_SEEKERS.map((p) => (
                <li key={p.name}><PersonCard p={p}><p className="mt-2 text-sm font-semibold">Wants {p.seeker!.area} · up to {formatKES(p.seeker!.budget)}</p></PersonCard></li>
              ))}
            </ul>
          </section>
        )}

        {!brand.demoOnly && <section className="mt-10 rounded-card bg-primary-dark p-6 text-center text-white">
          <h2 className="text-2xl font-extrabold">Ready for real rooms?</h2>
          <p className="mt-1 text-white/80">Create a free account to message hosts, save rooms and post your own.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href={appHref("/map")} className="inline-flex min-h-12 items-center rounded-full bg-white px-6 font-bold text-primary-dark">Find a room</Link>
            <Link href={appHref("/post")} className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-bold text-foreground">Post a room</Link>
          </div>
        </section>}
      </main>
    </div>
  );

}

function PersonCard({ p, children }: { p: DemoPerson; children?: React.ReactNode }) {
  return (
    <div className="h-full rounded-card border border-line bg-card p-4 shadow-soft">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-11 place-items-center rounded-full bg-primary-soft font-extrabold text-primary-dark">{p.name[0]}</span>
        <div><p className="font-extrabold">{p.name}, {p.age}</p><p className="text-sm text-muted">{p.occupation}</p></div>
        {p.verified && <span className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-extrabold text-primary-dark"><BadgeCheck size={12} aria-hidden />Verified</span>}
      </div>
      <p className="mt-2 text-sm">{p.bio}</p>
      <p className="mt-2 flex flex-wrap gap-1">{p.habits.map((h) => <span key={h} className="rounded-full bg-background px-2 py-0.5 text-xs font-semibold">{h}</span>)}</p>
      {children}
    </div>
  );
}

function Detail({ l, onBack, match }: { l: DemoListing; onBack: () => void; match: { score: number; reasons: string[] } | null }) {
  const [method, setMethod] = useState(l.split);
  const shares = sharesOf(l, method);
  const total = l.total_rent;
  return (
    <article>
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary-dark"><ArrowLeft size={16} aria-hidden />Back to results</button>
      <h1 className="mt-2 text-3xl font-extrabold">{l.title}</h1>
      <p className="mt-1 flex items-center gap-1 text-muted"><MapPin size={16} aria-hidden />{l.area} · {l.house ? HOUSE_LABEL[l.house] : ""} · {l.furnished ? "Furnished" : "Unfurnished"} · Available {l.available_from.toLowerCase()}</p>
      <p className="mt-3 max-w-2xl">{l.about}</p>
      {match && <p className="mt-3 inline-block rounded-2xl bg-lavender/30 px-4 py-2 text-sm"><b>{match.score}% match.</b> {match.reasons.join(" · ")}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section aria-labelledby="split-h" className="rounded-card border border-line bg-card p-5 shadow-soft">
            <h2 id="split-h" className="text-xl font-bold">How the rent is split</h2>
            <p className="text-sm text-muted">Total {formatKES(total)} a month. Try the different ways to split it. The shares always add up to the total.</p>
            <div role="group" aria-label="Split method" className="mt-3 flex flex-wrap gap-2">
              {SPLITS.filter(([k]) => k !== "percent" && k !== "fixed" || k === l.split).map(([k, label]) => <button key={k} type="button" aria-pressed={method === k} onClick={() => setMethod(k)} className={chip(method === k)}>{label}</button>)}
            </div>
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-[160px_1fr]">
              <Donut values={shares} label="Share of rent per room" centre={formatKES(total)} />
              <ul className="space-y-1.5">
                {l.rooms.map((r, i) => (
                  <li key={r.name} className="flex items-center gap-2 text-sm">
                    <span aria-hidden className="size-3 rounded-full" style={{ background: SHARE_COLORS[i % SHARE_COLORS.length] }} />
                    <span className="flex-1">{r.name}{!r.occupant && <span className="ml-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary-dark">Available</span>}</span>
                    <b>{formatKES(shares[i])}</b>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <FloorPlan rooms={l.rooms} shares={shares} />
          {l.rooms.some((r) => r.occupant) && (
            <section aria-labelledby="who-h">
              <h2 id="who-h" className="text-xl font-bold">Who lives here</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">{l.rooms.filter((r) => r.occupant && personByName(r.occupant)).map((r) => <li key={r.name}><PersonCard p={personByName(r.occupant!)!}><p className="mt-2 text-xs text-muted">{r.name}</p></PersonCard></li>)}</ul>
            </section>
          )}
        </div>
        <Chat host={l.rooms.find((r) => r.occupant)?.occupant ?? "the host"} />
      </div>
    </article>
  );
}

const SCRIPT: Record<string, string> = {
  "Is it still available?": "Yes, the room is still free. Would you like to come and see it this weekend?",
  "What is included in the rent?": "Water and Wi-Fi are included. Electricity tokens are split between us.",
  "Can I visit on Saturday?": "Saturday at 11am works. I will send the exact gate on the day. Please bring your ID.",
  "Do you allow guests?": "Yes, for a night or two. We just ask that you let everyone know first.",
};

function Chat({ host }: { host: string }) {
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([]);
  const [typing, setTyping] = useState(false);
  const ask = (q: string) => {
    if (typing) return;
    setLog((x) => [...x, { me: true, text: q }]);
    setTyping(true);
    setTimeout(() => { setLog((x) => [...x, { me: false, text: SCRIPT[q] }]); setTyping(false); }, 900);
  };
  return (
    <section aria-labelledby="chat-h" className="rounded-card border border-line bg-card p-5 shadow-soft">
      <h2 id="chat-h" className="text-xl font-bold">Message {host}</h2>
      <p className="text-sm text-muted">Phone numbers stay hidden until you both agree to share them. These replies are scripted for the demo.</p>
      <div className="mt-3 min-h-52 space-y-2 rounded-2xl bg-background p-3" aria-live="polite">
        {log.length === 0 && <p className="py-10 text-center text-sm text-muted">Pick a question below to start.</p>}
        {log.map((m, i) => <p key={i} className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm", m.me ? "ml-auto bg-primary-dark text-white" : "bg-white shadow-soft")}>{m.text}</p>)}
        {typing && <p className="w-14 rounded-2xl bg-white px-3 py-2 text-sm text-muted shadow-soft" aria-label={`${host} is typing`}>…</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.keys(SCRIPT).map((q) => <button key={q} type="button" disabled={typing} onClick={() => ask(q)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-sm font-semibold disabled:opacity-50"><Send size={13} aria-hidden />{q}</button>)}
      </div>
    </section>
  );
}
