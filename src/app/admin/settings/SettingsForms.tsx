"use client";

import { useState, useTransition, type ReactNode } from "react";
import { saveSetting, type Result } from "../actions";

const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4";
const btn = "min-h-11 rounded-full bg-primary-dark px-5 text-sm font-bold text-white disabled:opacity-60";
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return <section className="rounded-card border border-line bg-card p-5 shadow-soft"><h2 className="text-xl font-bold">{title}</h2>{note && <p className="text-sm text-muted">{note}</p>}<div className="mt-4 space-y-3">{children}</div></section>;
}

export function SettingsForms(p: { prices: Record<string, number>; maxPhotos: number; expiry: number; moderation: { keywords: string[]; profanity: string[]; duplicate_photos: boolean }; brandOverrides: { name?: string; support_email?: string; company_url?: string; logo_url?: string }; defaults: { name: string; support: string; company: string } }) {
  const [prices, setPrices] = useState(p.prices);
  const [photos, setPhotos] = useState(p.maxPhotos);
  const [expiry, setExpiry] = useState(p.expiry);
  const [kw, setKw] = useState(p.moderation.keywords.join("\n"));
  const [bad, setBad] = useState(p.moderation.profanity.join("\n"));
  const [dup, setDup] = useState(p.moderation.duplicate_photos);
  const [brand, setBrand] = useState(p.brandOverrides);
  const [msg, setMsg] = useState<{ k: string; r: Result } | null>(null);
  const [pending, start] = useTransition();
  const save = (k: string, f: () => Promise<Result>) => start(async () => setMsg({ k, r: await f() }));
  const note = (k: string) => (msg?.k === k ? <p role="status" className={`text-sm font-semibold ${msg.r.ok ? "text-primary-dark" : "text-red-700"}`}>{msg.r.message}</p> : null);

  return (
    <main className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold">Settings</h1>

      <Section title="Boosts" note="Prices in KES. Durations are fixed at 3, 7 and 30 days.">
        <div className="grid grid-cols-3 gap-3">{(["3", "7", "30"] as const).map((d) => <div key={d}><label htmlFor={`bp${d}`} className="text-sm font-bold">{d} days</label><input id={`bp${d}`} type="number" min={10} value={prices[d]} onChange={(e) => setPrices({ ...prices, [d]: Number(e.target.value) })} className={field} /></div>)}</div>
        <button className={btn} disabled={pending} onClick={() => save("boost", () => saveSetting("boost_prices", prices))}>Save prices</button>{note("boost")}
      </Section>

      <Section title="Listings">
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="ex" className="text-sm font-bold">Listing lifetime (days)</label><input id="ex" type="number" min={1} max={365} value={expiry} onChange={(e) => setExpiry(Number(e.target.value))} className={field} /></div>
          <div><label htmlFor="mp" className="text-sm font-bold">Maximum photos</label><input id="mp" type="number" min={1} max={30} value={photos} onChange={(e) => setPhotos(Number(e.target.value))} className={field} /></div>
        </div>
        <button className={btn} disabled={pending} onClick={() => save("list", async () => { const a = await saveSetting("listing_expiry_days", expiry); return a.ok ? saveSetting("max_photos", photos) : a; })}>Save</button>{note("list")}
      </Section>

      <Section title="Moderation rules" note="Listings and messages that contain these words are flagged for review. One entry per line.">
        <div><label htmlFor="kw" className="text-sm font-bold">Scam wording</label><textarea id="kw" rows={5} value={kw} onChange={(e) => setKw(e.target.value)} className={`${field} py-3`} /></div>
        <div><label htmlFor="pf" className="text-sm font-bold">Profanity</label><textarea id="pf" rows={3} value={bad} onChange={(e) => setBad(e.target.value)} className={`${field} py-3`} /></div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={dup} onChange={(e) => setDup(e.target.checked)} className="size-5 accent-[#1d8a79]" />Flag photos already used on another host&apos;s listing</label>
        <button className={btn} disabled={pending} onClick={() => save("mod", () => saveSetting("moderation", { keywords: lines(kw), profanity: lines(bad), duplicate_photos: dup }))}>Save rules</button>{note("mod")}
      </Section>

      <Section title="Brand" note={`Overrides for the support contact and company link. The product name and colours live in src/config/brand.ts (currently “${p.defaults.name}”).`}>
        <div><label htmlFor="bn" className="text-sm font-bold">Product name</label><input id="bn" value={brand.name ?? ""} placeholder={p.defaults.name} onChange={(e) => setBrand({ ...brand, name: e.target.value })} className={field} /></div>
        <div><label htmlFor="be" className="text-sm font-bold">Support email</label><input id="be" type="email" value={brand.support_email ?? ""} placeholder={p.defaults.support} onChange={(e) => setBrand({ ...brand, support_email: e.target.value })} className={field} /></div>
        <div><label htmlFor="bc" className="text-sm font-bold">Oduma Corp link</label><input id="bc" type="url" value={brand.company_url ?? ""} placeholder={p.defaults.company} onChange={(e) => setBrand({ ...brand, company_url: e.target.value })} className={field} /></div>
        <div><label htmlFor="bl" className="text-sm font-bold">Logo image link (optional)</label><input id="bl" type="url" value={brand.logo_url ?? ""} onChange={(e) => setBrand({ ...brand, logo_url: e.target.value })} className={field} /></div>
        <button className={btn} disabled={pending} onClick={() => save("brand", () => saveSetting("brand_overrides", brand))}>Save brand</button>{note("brand")}
      </Section>
    </main>
  );
}
