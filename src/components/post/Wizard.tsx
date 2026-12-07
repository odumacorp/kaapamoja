"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, ImagePlus, Search, Star, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { reverseArea, searchPlaces, type Place } from "@/lib/geo";
import { processPhoto } from "@/lib/images";
import { computeShares, syncRooms } from "@/lib/listing/split";
import { emptyDraft, HOUSE, HOUSE_LABEL, publishSchema, RULES, UTILITIES, type Draft } from "@/lib/listing/types";
import { appHref } from "@/config/brand";
import { cn } from "@/lib/utils";
import { PreviewCard } from "./PreviewCard";
import { SplitEditor } from "./SplitEditor";

const PinPicker = dynamic(() => import("@/components/map/PinPicker"), { ssr: false, loading: () => <div className="h-72 animate-pulse rounded-card bg-line" /> });

type Me = { id: string; first_name: string | null; age_range: string | null; occupation: string | null; campus: string | null; bio: string | null; habits: Record<string, boolean>; phone_verified: boolean; id_verified: boolean; photo_url: string | null };
const STEPS = ["Location", "Photos", "The place", "Rent split", "Rules", "About you", "Review"] as const;
const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-base";
const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-sm font-semibold", on ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white");
const MAX_PHOTOS = 15;

export function Wizard({ me, initial, maxPhotos = MAX_PHOTOS }: { me: Me; initial?: Draft; maxPhotos?: number }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const storageKey = `kp-draft-${initial?.id ?? "new"}`;
  const [d, setD] = useState<Draft>(initial ?? emptyDraft());
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState<"" | "draft" | "publish" | "photo">("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (initial) return;
    try { const s = localStorage.getItem(storageKey); if (s) setD(JSON.parse(s)); } catch {}
  }, [initial, storageKey]);
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(d)); }, [d, storageKey]);

  const set = useCallback((p: Partial<Draft>) => setD((x) => {
    const n = { ...x, ...p };
    if ("people_total" in p || "spots_open" in p || n.rooms.length !== n.people_total) {
      n.spots_open = Math.min(n.spots_open, n.people_total);
      n.rooms = syncRooms(n.rooms, n.people_total, n.spots_open);
    }
    return n;
  }), []);
  useEffect(() => { setD((x) => (x.rooms.length === x.people_total ? x : { ...x, rooms: syncRooms(x.rooms, x.people_total, x.spots_open) })); }, []);

  async function save(publish: boolean) {
    setNotice("");
    if (publish) {
      const r = publishSchema.safeParse({ ...d, lat: d.lat ?? undefined, title: d.title || `${HOUSE_LABEL[d.house]} in ${d.area}` });
      if (!r.success) { setErrors(r.error.issues.map((i) => i.message)); return; }
    } else if (d.lat == null || !d.total_rent) { setErrors(["Add a location and the rent to save a draft."]); return; }
    setErrors([]); setBusy(publish ? "publish" : "draft");
    const row = {
      owner_id: me.id, type: "shared_room" as const, status: publish ? "published" : "draft",
      title: d.title || `${HOUSE_LABEL[d.house]} in ${d.area || "Nairobi"}`, description: d.description || null,
      area: d.area, address: d.address || null, location: `SRID=4326;POINT(${d.lng} ${d.lat})`, public_exact: d.public_exact,
      house: d.house, furnished: d.furnished, available_from: d.available_from || null, total_rent: d.total_rent, deposit: d.deposit || null,
      utilities: d.utilities, utilities_split_separately: d.utilities_split_separately, people_total: d.people_total, spots_open: d.spots_open,
      split: d.split, rooms: d.rooms, rules: d.rules, rules_text: d.rules_text || null, gender_pref: d.gender_pref, contact_pref: d.contact_pref,
    };
    const q = d.id ? supabase.from("listings").update(row).eq("id", d.id).select("id,status").single() : supabase.from("listings").insert(row).select("id,status").single();
    const { data, error } = await q;
    if (error || !data) { setBusy(""); setErrors(["We could not save your listing. Please try again."]); return; }
    await supabase.from("listing_photos").delete().eq("listing_id", data.id);
    if (d.photos.length) {
      const { error: pe } = await supabase.from("listing_photos").insert(d.photos.map((p, i) => ({ listing_id: data.id, url: p.url, blur_data: p.blur, image_hash: p.hash, position: i, is_cover: i === 0 })));
      if (pe) { setBusy(""); setErrors(["Your listing saved, but the photos did not. Open it from My listings and try again."]); return; }
    }
    localStorage.removeItem(storageKey);
    setBusy("");
    if (!publish) { setD((x) => ({ ...x, id: data.id })); setNotice("Draft saved. Find it in My listings."); return; }
    router.push(data.status === "pending" ? `${appHref("/post/manage")}?held=1` : appHref(`/listing/${data.id}`));
  }

  const next = () => { setErrors([]); setStep((s) => Math.min(s + 1, STEPS.length - 1)); window.scrollTo({ top: 0 }); };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">{d.id ? "Edit your listing" : "Post a room"}</h1>
        <Link href={appHref("/post/manage")} className="flex min-h-11 items-center text-sm font-semibold text-primary-dark">My listings</Link>
      </div>
      <div className="mt-3" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
        <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-primary-dark transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <p className="mt-1 text-sm font-semibold text-muted">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0 rounded-card border border-line bg-card p-5 shadow-soft">
          {step === 0 && <LocationStep d={d} set={set} />}
          {step === 1 && <PhotosStep max={maxPhotos} d={d} set={set} uid={me.id} busy={busy === "photo"} setBusy={(b) => setBusy(b ? "photo" : "")} />}
          {step === 2 && <PlaceStep d={d} set={set} />}
          {step === 3 && <SplitEditor d={d} set={set} />}
          {step === 4 && <RulesStep d={d} set={set} />}
          {step === 5 && <AboutStep me={me} />}
          {step === 6 && <ReviewStep d={d} set={set} />}

          {errors.length > 0 && <ul role="alert" className="mt-4 space-y-1 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          {notice && <p role="status" className="mt-4 rounded-2xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary-dark">{notice}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {step > 0 && <button type="button" onClick={back} className="inline-flex min-h-12 items-center gap-1 rounded-full border border-line bg-white px-5 font-bold"><ArrowLeft size={16} aria-hidden />Back</button>}
            <button type="button" onClick={() => save(false)} disabled={busy !== ""} className="min-h-12 rounded-full px-4 text-sm font-bold text-primary-dark disabled:opacity-60">{busy === "draft" ? "Saving…" : "Save draft"}</button>
            <span className="flex-1" />
            {step < STEPS.length - 1
              ? <button type="button" onClick={next} className="inline-flex min-h-12 items-center gap-1 rounded-full bg-primary-dark px-6 font-bold text-white">Next<ArrowRight size={16} aria-hidden /></button>
              : <button type="button" onClick={() => save(true)} disabled={busy !== ""} className="min-h-12 rounded-full bg-primary-dark px-6 font-bold text-white disabled:opacity-60">{busy === "publish" ? "Publishing…" : "Publish"}</button>}
          </div>
        </section>
        <aside className="lg:sticky lg:top-6 lg:self-start"><h2 className="mb-2 text-sm font-bold text-muted">Live preview</h2><PreviewCard d={d} /></aside>
      </div>
    </main>
  );
}

type StepProps = { d: Draft; set: (p: Partial<Draft>) => void };

export function LocationStep({ d, set }: StepProps) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const ctl = useRef<AbortController | null>(null);

  useEffect(() => {
    if (q.trim().length < 3) { setResults([]); return; }
    const t = setTimeout(async () => {
      ctl.current?.abort(); ctl.current = new AbortController();
      try { setResults(await searchPlaces(q, ctl.current.signal)); } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [q]);

  async function place(lat: number, lng: number, known?: Place) {
    set({ lat, lng });
    const r = known?.area ? { area: known.area, address: known.label } : await reverseArea(lat, lng);
    set({ lat, lng, area: r.area || d.area, address: r.address || d.address });
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Where is the place?</h2>
      <div className="relative mt-3">
        <label htmlFor="addr" className="text-sm font-bold">Search an address or estate</label>
        <div className="relative"><Search aria-hidden size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input id="addr" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Argwings Kodhek Road" className={cn(field, "pl-11")} autoComplete="off" /></div>
        {results.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
            {results.map((r) => <li key={`${r.lat}${r.lng}`}><button type="button" className="min-h-11 w-full px-4 py-2 text-left text-sm hover:bg-primary-soft" onClick={() => { setQ(""); setResults([]); place(r.lat, r.lng, r); }}>{r.label}</button></li>)}
          </ul>
        )}
      </div>
      <p className="mb-2 mt-3 text-sm text-muted">Or tap the map, then drag the pin to the exact spot.</p>
      <PinPicker lat={d.lat} lng={d.lng} onChange={(la, ln) => place(la, ln)} showApprox={!d.public_exact} />
      <div className="mt-4"><label htmlFor="area" className="text-sm font-bold">Neighbourhood</label><input id="area" value={d.area} onChange={(e) => set({ area: e.target.value })} className={field} /></div>
      <fieldset className="mt-4">
        <legend className="text-sm font-bold">What do people see on the map?</legend>
        {[[false, "Approximate area only (about 300 m circle)", "Recommended. You share the exact address in chat when you choose."], [true, "The exact pin", "Anyone can see precisely where the house is."]].map(([v, t, s]) => (
          <label key={String(v)} className="mt-2 flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border border-line p-3">
            <input type="radio" name="vis" checked={d.public_exact === v} onChange={() => set({ public_exact: v as boolean })} className="mt-1 size-5 accent-[#1d8a79]" />
            <span><span className="block font-semibold">{t as string}</span><span className="text-sm text-muted">{s as string}</span></span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}

export function PhotosStep({ d, set, uid, busy, setBusy, max = MAX_PHOTOS }: StepProps & { max?: number; uid: string; busy: boolean; setBusy: (b: boolean) => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [err, setErr] = useState("");
  const drag = useRef<number | null>(null);

  async function add(files: FileList | null) {
    if (!files) return;
    setErr(""); setBusy(true);
    const added: Draft["photos"] = [];
    for (const f of Array.from(files).slice(0, max - d.photos.length)) {
      if (!f.type.startsWith("image/")) continue;
      try {
        const { blob, blur, hash } = await processPhoto(f);
        const path = `${uid}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from("listing-photos").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        added.push({ url: supabase.storage.from("listing-photos").getPublicUrl(path).data.publicUrl, blur, hash });
      } catch { setErr("One photo could not be uploaded. Try again."); }
    }
    const dup = added.some((a) => d.photos.some((p) => p.hash === a.hash));
    if (dup) setErr("Some of these look like photos you already added.");
    set({ photos: [...d.photos, ...added] });
    setBusy(false);
  }
  const move = (from: number, to: number) => { if (to < 0 || to >= d.photos.length) return; const p = [...d.photos]; const [m] = p.splice(from, 1); p.splice(to, 0, m); set({ photos: p }); };

  return (
    <div>
      <h2 className="text-xl font-bold">Add photos</h2>
      <p className="text-sm text-muted">Up to {max}. The first photo is the cover. Drag to reorder, or use the arrows.</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {d.photos.map((p, i) => (
          <li key={p.url} draggable onDragStart={() => (drag.current = i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drag.current != null && move(drag.current, i)}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`Photo ${i + 1}${i === 0 ? ", cover" : ""}`} className="size-full object-cover" style={{ backgroundImage: `url(${p.blur})`, backgroundSize: "cover" }} />
            {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-xs font-extrabold">Cover</span>}
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => set({ photos: d.photos.filter((_, j) => j !== i) })} className="absolute right-1 top-1 grid size-9 place-items-center rounded-full bg-white/90"><X size={16} /></button>
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/50 p-1">
              <button type="button" aria-label="Move earlier" onClick={() => move(i, i - 1)} className="grid size-9 place-items-center rounded-full bg-white/90"><ChevronLeft size={16} /></button>
              {i !== 0 && <button type="button" aria-label="Make cover" onClick={() => move(i, 0)} className="grid size-9 place-items-center rounded-full bg-white/90"><Star size={16} /></button>}
              <button type="button" aria-label="Move later" onClick={() => move(i, i + 1)} className="grid size-9 place-items-center rounded-full bg-white/90"><ChevronRight size={16} /></button>
            </div>
          </li>
        ))}
        {d.photos.length < max && (
          <li><label className="grid aspect-[4/3] min-h-11 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line bg-background text-center text-sm font-semibold text-muted hover:border-primary">
            <span><ImagePlus className="mx-auto" aria-hidden />{busy ? "Uploading…" : "Add photos"}</span>
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          </label></li>
        )}
      </ul>
      {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
    </div>
  );
}

function PlaceStep({ d, set }: StepProps) {
  const setU = (k: string, v: Partial<{ included: boolean; amount: number }>) => set({ utilities: { ...d.utilities, [k]: { ...(d.utilities[k] ?? { included: false, amount: 0 }), ...v } } });
  const num = (v: string) => Math.max(0, Number(v) || 0);
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">About the place</h2>
      <div><span className="text-sm font-bold" id="ht">House type</span>
        <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="ht">{HOUSE.map((h) => <button key={h} type="button" role="radio" aria-checked={d.house === h} onClick={() => set({ house: h })} className={chip(d.house === h)}>{HOUSE_LABEL[h]}</button>)}</div></div>
      <div className="flex flex-wrap gap-4">
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={d.furnished} onChange={(e) => set({ furnished: e.target.checked })} className="size-5 accent-[#1d8a79]" />Furnished</label>
        <div><label htmlFor="avail" className="text-sm font-bold">Available from</label><input id="avail" type="date" value={d.available_from} onChange={(e) => set({ available_from: e.target.value })} className={field} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="rent" className="text-sm font-bold">Total monthly rent (KES)</label><input id="rent" type="number" inputMode="numeric" min={0} step={500} value={d.total_rent || ""} onChange={(e) => set({ total_rent: num(e.target.value) })} className={field} /></div>
        <div><label htmlFor="dep" className="text-sm font-bold">Deposit (KES)</label><input id="dep" type="number" inputMode="numeric" min={0} step={500} value={d.deposit || ""} onChange={(e) => set({ deposit: num(e.target.value) })} className={field} /></div>
        <div><label htmlFor="ppl" className="text-sm font-bold">People sharing (including you)</label><input id="ppl" type="number" min={2} max={8} value={d.people_total} onChange={(e) => set({ people_total: Math.min(8, Math.max(2, num(e.target.value))) })} className={field} /></div>
        <div><label htmlFor="open" className="text-sm font-bold">Spots still open</label><input id="open" type="number" min={1} max={d.people_total} value={d.spots_open} onChange={(e) => set({ spots_open: Math.min(d.people_total, Math.max(1, num(e.target.value))) })} className={field} /></div>
      </div>
      <fieldset><legend className="text-sm font-bold">Utilities</legend>
        <p className="text-sm text-muted">Tick what is included in the rent. Otherwise add the monthly cost.</p>
        <ul className="mt-2 space-y-2">{UTILITIES.map(([k, l]) => { const u = d.utilities[k]; return (
          <li key={k} className="flex flex-wrap items-center gap-3 rounded-2xl bg-background p-2 pl-3">
            <span className="min-w-36 flex-1 text-sm font-semibold">{l}</span>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={u?.included ?? false} onChange={(e) => setU(k, { included: e.target.checked })} className="size-5 accent-[#1d8a79]" />Included</label>
            {!u?.included && <><label htmlFor={`u-${k}`} className="sr-only">{l} cost per month</label><input id={`u-${k}`} type="number" min={0} placeholder="KES" value={u?.amount || ""} onChange={(e) => setU(k, { amount: num(e.target.value) })} className="min-h-11 w-28 rounded-xl border border-line bg-white px-3 text-right" /></>}
          </li>); })}</ul>
      </fieldset>
    </div>
  );
}

function RulesStep({ d, set }: StepProps) {
  const G = [["any", "Anyone"], ["women", "Women only"], ["men", "Men only"], ["mixed", "Mixed"]] as const;
  const C = [["everyone", "Everyone"], ["verified", "Verified users only"], ["students", "Students"], ["professionals", "Working professionals"]] as const;
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">Who and how</h2>
      <div><span className="text-sm font-bold" id="gp">Gender preference</span><div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="gp">{G.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={d.gender_pref === v} onClick={() => set({ gender_pref: v })} className={chip(d.gender_pref === v)}>{l}</button>)}</div></div>
      <div><span className="text-sm font-bold" id="cp">Who can see and contact you</span><div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="cp">{C.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={d.contact_pref === v} onClick={() => set({ contact_pref: v })} className={chip(d.contact_pref === v)}>{l}</button>)}</div></div>
      <div><span className="text-sm font-bold" id="hr">House rules</span><div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-labelledby="hr">{RULES.map(([k, l]) => <button key={k} type="button" aria-pressed={!!d.rules[k]} onClick={() => set({ rules: { ...d.rules, [k]: !d.rules[k] } })} className={chip(!!d.rules[k])}>{l}</button>)}</div></div>
      <div><label htmlFor="rt" className="text-sm font-bold">Anything else?</label><textarea id="rt" rows={3} maxLength={500} value={d.rules_text} onChange={(e) => set({ rules_text: e.target.value })} className={cn(field, "py-3")} /></div>
    </div>
  );
}

function AboutStep({ me }: { me: Me }) {
  const habits = Object.entries(me.habits ?? {}).filter(([, v]) => v).map(([k]) => k.replace(/_/g, " "));
  return (
    <div>
      <h2 className="text-xl font-bold">About you</h2>
      <p className="text-sm text-muted">This is the card seekers see, so they know who they would live with.</p>
      <div className="mt-4 rounded-card border border-line bg-background p-4">
        <p className="flex items-center gap-2 text-lg font-extrabold">{me.first_name || "Add your first name"}{me.phone_verified && <BadgeCheck size={18} className="text-primary-dark" aria-label="Phone verified" />}{me.id_verified && <BadgeCheck size={18} className="text-sky" aria-label="ID verified" />}</p>
        <p className="text-sm text-muted">{[me.age_range, me.occupation || me.campus].filter(Boolean).join(" · ") || "Add your age range and occupation"}</p>
        {habits.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">{habits.map((h) => <li key={h} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold capitalize">{h}</li>)}</ul>}
        {me.bio && <p className="mt-2 text-sm">{me.bio}</p>}
      </div>
      <Link href={appHref("/profile")} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary-dark underline">Edit your profile (your draft is saved)</Link>
    </div>
  );
}

function ReviewStep({ d, set }: StepProps) {
  const shares = computeShares(d.total_rent, d.split, d.rooms);
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Review and publish</h2>
      <div><label htmlFor="title" className="text-sm font-bold">Title</label><input id="title" maxLength={80} placeholder={`${HOUSE_LABEL[d.house]} in ${d.area || "your area"}`} value={d.title} onChange={(e) => set({ title: e.target.value })} className={field} /></div>
      <div><label htmlFor="desc" className="text-sm font-bold">Describe the home and the people</label><textarea id="desc" rows={4} maxLength={1000} value={d.description} onChange={(e) => set({ description: e.target.value })} className={cn(field, "py-3")} /></div>
      <ul className="space-y-1 rounded-2xl bg-background p-4 text-sm">
        <li><b>Location:</b> {d.area || "–"} ({d.public_exact ? "exact pin" : "approximate area"})</li>
        <li><b>Photos:</b> {d.photos.length}</li>
        <li><b>Rent:</b> KES {d.total_rent.toLocaleString("en-KE")} shared by {d.people_total} ({d.spots_open} open)</li>
        <li><b>Lowest share:</b> {shares.length ? `KES ${Math.min(...shares).toLocaleString("en-KE")}` : "–"}</li>
      </ul>
      <p className="text-sm text-muted">Listings stay live for 30 days. We will remind you before yours expires.</p>
    </div>
  );
}
