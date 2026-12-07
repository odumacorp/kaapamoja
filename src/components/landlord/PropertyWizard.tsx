"use client";

import Link from "next/link";
import { useRef, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LocationStep, PhotosStep } from "@/components/post/Wizard";
import { PlacesEditor, savePlaces } from "./PlacesEditor";
import { AMENITIES, type NearbyPlace } from "@/lib/landlord/places";
import { emptyDraft, HOUSE, HOUSE_LABEL, RULES, type Draft } from "@/lib/listing/types";
import { appHref } from "@/config/brand";
import { cn, formatKES } from "@/lib/utils";

type Unit = { house: (typeof HOUSE)[number]; rent: number; deposit: number; vacant: number; sharing: boolean; sharers: number; furnished: boolean };
const STEPS = ["Property", "Photos", "Amenities and rules", "Units", "Nearby places", "Review"] as const;
const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-base";
const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-sm font-semibold", on ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white");
const newUnit = (): Unit => ({ house: "1br", rent: 0, deposit: 0, vacant: 1, sharing: false, sharers: 2, furnished: false });
const num = (v: string) => Math.max(0, Number(v) || 0);

export function PropertyWizard({ uid }: { uid: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [d, setD] = useState<Draft>({ ...emptyDraft(), public_exact: true });
  const [name, setName] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [units, setUnits] = useState<Unit[]>([newUnit()]);
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const setUnit = (i: number, p: Partial<Unit>) => setUnits((u) => u.map((x, j) => (j === i ? { ...x, ...p } : x)));

  function validate(): string[] {
    const e: string[] = [];
    if (!name.trim()) e.push("Give the property a name");
    if (d.lat == null || d.lng == null) e.push("Drop a pin on the map");
    if (!d.area.trim()) e.push("Add the neighbourhood");
    if (d.photos.length === 0) e.push("Add at least one photo");
    if (units.length === 0 || units.some((u) => u.rent < 1000)) e.push("Every unit needs a monthly rent");
    return e;
  }

  async function publish() {
    const e = validate();
    if (e.length) return setErrors(e);
    setErrors([]); setBusy(true);
    const loc = `SRID=4326;POINT(${d.lng} ${d.lat})`;
    const { data: prop, error } = await supabase.from("properties").insert({ owner_id: uid, name: name.trim(), area: d.area, address: d.address || null, location: loc, amenities, rules: d.rules }).select("id").single();
    if (error || !prop) { setBusy(false); return setErrors(["We could not save the property. Please try again."]); }

    for (const u of units) {
      const people = u.sharing ? u.sharers : 1;
      const rooms = u.sharing ? Array.from({ length: people }, (_, i) => ({ name: `Room ${i + 1}`, weight: 1, percent: Math.floor(100 / people), fixed: 0, occupant: null, w: 3.4, d: 3.2 })) : [];
      const { data: l, error: le } = await supabase.from("listings").insert({
        owner_id: uid, type: "landlord_unit", status: "published", property_id: prop.id,
        title: `${HOUSE_LABEL[u.house]} at ${name.trim()}`.slice(0, 80), area: d.area, address: d.address || null, location: loc, public_exact: d.public_exact,
        house: u.house, furnished: u.furnished, total_rent: u.rent, deposit: u.deposit || null, people_total: people, spots_open: people, units_vacant: u.vacant,
        sharing_allowed: u.sharing, split: "equal", rooms, rules: d.rules, amenities,
      }).select("id").single();
      if (le || !l) { setBusy(false); return setErrors(["One of the units could not be saved. Check it and try again."]); }
      await supabase.from("listing_photos").insert(d.photos.map((p, i) => ({ listing_id: l.id, url: p.url, blur_data: p.blur, image_hash: p.hash, position: i, is_cover: i === 0 })));
      await savePlaces(supabase, l.id, places);
    }
    router.push(appHref("/landlord"));
  }

  const next = () => { setErrors([]); setStep((s) => Math.min(s + 1, STEPS.length - 1)); window.scrollTo({ top: 0 }); };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Add a property</h1><Link href={appHref("/landlord")} className="flex min-h-11 items-center text-sm font-semibold text-primary-dark">Cancel</Link></div>
      <div className="mt-3" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
        <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-primary-dark transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <p className="mt-1 text-sm font-semibold text-muted">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
      </div>

      <section className="mt-6 rounded-card border border-line bg-card p-5 shadow-soft">
        {step === 0 && <><div className="mb-5"><label htmlFor="pname" className="text-sm font-bold">Property name</label><input id="pname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mwangaza Apartments" className={field} /></div><LocationStep d={d} set={set} /></>}
        {step === 1 && <PhotosStep d={d} set={set} uid={uid} busy={photoBusy} setBusy={setPhotoBusy} />}
        {step === 2 && (
          <div className="space-y-5">
            <div><h2 className="text-xl font-bold">Amenities</h2><div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Amenities">{AMENITIES.map(([k, l]) => <button key={k} type="button" aria-pressed={amenities.includes(k)} onClick={() => setAmenities(amenities.includes(k) ? amenities.filter((x) => x !== k) : [...amenities, k])} className={chip(amenities.includes(k))}>{l}</button>)}</div></div>
            <div><h2 className="text-xl font-bold">House rules</h2><div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="House rules">{RULES.map(([k, l]) => <button key={k} type="button" aria-pressed={!!d.rules[k]} onClick={() => set({ rules: { ...d.rules, [k]: !d.rules[k] } })} className={chip(!!d.rules[k])}>{l}</button>)}</div></div>
          </div>
        )}
        {step === 3 && (
          <div>
            <h2 className="text-xl font-bold">Units</h2><p className="text-sm text-muted">One entry per unit type. Each becomes its own listing, so you can set prices separately.</p>
            <ul className="mt-4 space-y-4">
              {units.map((u, i) => (
                <li key={i} className="rounded-card border border-line bg-background p-4">
                  <div className="flex items-center justify-between"><p className="font-bold">Unit type {i + 1}</p>{units.length > 1 && <button type="button" aria-label={`Remove unit type ${i + 1}`} onClick={() => setUnits(units.filter((_, j) => j !== i))} className="grid size-11 place-items-center"><Trash2 size={16} className="text-red-700" /></button>}</div>
                  <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="House type">{HOUSE.map((h) => <button key={h} type="button" role="radio" aria-checked={u.house === h} onClick={() => setUnit(i, { house: h })} className={chip(u.house === h)}>{HOUSE_LABEL[h]}</button>)}</div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div><label htmlFor={`r${i}`} className="text-sm font-bold">Rent per month (KES)</label><input id={`r${i}`} type="number" inputMode="numeric" min={0} step={500} value={u.rent || ""} onChange={(e) => setUnit(i, { rent: num(e.target.value) })} className={field} /></div>
                    <div><label htmlFor={`d${i}`} className="text-sm font-bold">Deposit (KES)</label><input id={`d${i}`} type="number" inputMode="numeric" min={0} step={500} value={u.deposit || ""} onChange={(e) => setUnit(i, { deposit: num(e.target.value) })} className={field} /></div>
                    <div><label htmlFor={`v${i}`} className="text-sm font-bold">Vacant units</label><input id={`v${i}`} type="number" min={1} value={u.vacant} onChange={(e) => setUnit(i, { vacant: Math.max(1, num(e.target.value)) })} className={field} /></div>
                  </div>
                  <label className="mt-3 flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={u.furnished} onChange={(e) => setUnit(i, { furnished: e.target.checked })} className="size-5 accent-[#1d8a79]" />Furnished</label>
                  <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={u.sharing} onChange={(e) => setUnit(i, { sharing: e.target.checked })} className="size-5 accent-[#1d8a79]" />Allow seekers to team up and share this unit</label>
                  {u.sharing && <div className="ml-8"><label htmlFor={`s${i}`} className="text-sm font-bold">Up to how many people? {u.sharers}</label><input id={`s${i}`} type="range" min={2} max={5} value={u.sharers} onChange={(e) => setUnit(i, { sharers: Number(e.target.value) })} className="h-11 w-full accent-[#1d8a79]" />{u.rent > 0 && <p className="text-sm text-muted">About {formatKES(u.rent / u.sharers)} each</p>}</div>}
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setUnits([...units, newUnit()])} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-bold"><Plus size={16} aria-hidden />Add another unit type</button>
          </div>
        )}
        {step === 4 && (d.lat != null && d.lng != null
          ? <div><h2 className="text-xl font-bold">Nearby places</h2><p className="mb-3 text-sm text-muted">Tenants like to know what is close. We load shops, stages, roads and more from OpenStreetMap. Remove, edit or add your own.</p><PlacesEditor lat={d.lat} lng={d.lng} places={places} onChange={setPlaces} /></div>
          : <p className="text-muted">Set the property location first.</p>)}
        {step === 5 && (
          <div className="space-y-3">
            <h2 className="text-xl font-bold">Review</h2>
            <ul className="space-y-1 rounded-2xl bg-background p-4 text-sm">
              <li><b>Property:</b> {name || "–"} · {d.area || "–"} ({d.public_exact ? "exact pin" : "approximate area"})</li>
              <li><b>Photos:</b> {d.photos.length}</li><li><b>Amenities:</b> {amenities.length}</li><li><b>Nearby places:</b> {places.length}</li>
              {units.map((u, i) => <li key={i}><b>{HOUSE_LABEL[u.house]}:</b> {formatKES(u.rent)} · {u.vacant} vacant{u.sharing ? " · sharing allowed" : ""}</li>)}
            </ul>
            <p className="text-sm text-muted">Each unit goes live as its own listing for 30 days. You can change prices any time.</p>
          </div>
        )}

        {errors.length > 0 && <ul role="alert" className="mt-4 space-y-1 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        <div className="mt-6 flex items-center gap-3">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="inline-flex min-h-12 items-center gap-1 rounded-full border border-line bg-white px-5 font-bold"><ArrowLeft size={16} aria-hidden />Back</button>}
          <span className="flex-1" />
          {step < STEPS.length - 1 ? <button type="button" onClick={next} className="inline-flex min-h-12 items-center gap-1 rounded-full bg-primary-dark px-6 font-bold text-white">Next<ArrowRight size={16} aria-hidden /></button>
            : <button type="button" onClick={publish} disabled={busy} className="min-h-12 rounded-full bg-primary-dark px-6 font-bold text-white disabled:opacity-60">{busy ? "Publishing…" : "Publish units"}</button>}
        </div>
      </section>
    </main>
  );
}
