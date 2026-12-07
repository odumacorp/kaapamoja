"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeCheck, BarChart3, Building2, Eye, Heart, MapPinned, MessageCircle, Plus, Rocket, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PlacesEditor, savePlaces } from "@/components/landlord/PlacesEditor";
import type { NearbyPlace, PlaceCategory } from "@/lib/landlord/places";
import { HOUSE_LABEL } from "@/lib/listing/types";
import { appHref } from "@/config/brand";
import { cn, formatKES } from "@/lib/utils";
import type { OverviewRow, SeriesRow } from "./PerfCharts";

const SeriesChart = dynamic(() => import("./PerfCharts").then((m) => m.SeriesChart), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-card bg-line" /> });
const OverviewChart = dynamic(() => import("./PerfCharts").then((m) => m.OverviewChart), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-card bg-line" /> });

type Unit = { id: string; property_id: string | null; title: string; house: keyof typeof HOUSE_LABEL | null; status: string; total_rent: number; units_vacant: number; sharing_allowed: boolean; people_total: number; boosted_until: string | null };
type Stat = { listing_id: string; views: number; saves: number; inquiries: number; messages: number };
type Hist = { listing_id: string; old_price: number | null; new_price: number; changed_at: string };
type Verification = { status: string; reason: string | null; kind: string } | null;

const STATUS: Record<string, string> = { published: "Live", paused: "Paused", filled: "Filled", expired: "Expired", pending: "Under review", hidden: "Hidden", draft: "Draft" };
const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-primary-soft";

export function Dashboard({ verified, verification, properties, units: initial, stats, unread, history }: { verified: boolean; verification: Verification; properties: { id: string; name: string; area: string | null }[]; units: Unit[]; stats: Stat[]; unread: number; history: Hist[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [units, setUnits] = useState(initial);
  const [editPrice, setEditPrice] = useState<{ id: string; value: number } | null>(null);
  const [placesFor, setPlacesFor] = useState<{ id: string; lat: number; lng: number; places: NearbyPlace[] } | null>(null);
  const [perf, setPerf] = useState<{ id: string; rows: SeriesRow[] } | null>(null);
  const [msg, setMsg] = useState("");
  const [hist, setHist] = useState(history);
  const stat = (id: string) => stats.find((s) => s.listing_id === id) ?? { listing_id: id, views: 0, saves: 0, inquiries: 0, messages: 0 };

  const totals = units.reduce((a, u) => { const s = stat(u.id); return { views: a.views + s.views, saves: a.saves + s.saves, inquiries: a.inquiries + s.inquiries }; }, { views: 0, saves: 0, inquiries: 0 });
  const vacant = units.filter((u) => u.status === "published").reduce((a, u) => a + u.units_vacant, 0);
  const overview: OverviewRow[] = units.map((u, i) => ({ name: `${HOUSE_LABEL[u.house ?? "1br"]} ${i + 1}`, ...(({ views, saves, inquiries }) => ({ views, saves, inquiries }))(stat(u.id)) }));
  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(""), 3000); };

  async function update(id: string, patch: Partial<Unit>, ok = "Saved.") {
    const { error } = await supabase.from("listings").update(patch).eq("id", id);
    if (error) return flash("That did not work. Please try again.");
    setUnits((u) => u.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    flash(ok);
  }

  async function savePrice() {
    if (!editPrice || editPrice.value < 1000) return;
    const u = units.find((x) => x.id === editPrice.id)!;
    await update(editPrice.id, { total_rent: editPrice.value }, "Price updated.");
    setHist((h) => [{ listing_id: editPrice.id, old_price: u.total_rent, new_price: editPrice.value, changed_at: new Date().toISOString() }, ...h]);
    setEditPrice(null);
  }

  async function openPlaces(id: string) {
    const [{ data: l }, { data: p }] = await Promise.all([
      supabase.from("listings_view").select("lat, lng").eq("id", id).single(),
      supabase.from("nearby_places_view").select("category, name, note, source, lat, lng").eq("listing_id", id),
    ]);
    if (l) setPlacesFor({ id, lat: l.lat, lng: l.lng, places: (p ?? []).map((x) => ({ category: x.category as PlaceCategory, name: x.name, note: x.note ?? "", source: x.source, lat: x.lat, lng: x.lng })) });
  }

  async function openPerf(id: string) {
    const { data, error } = await supabase.rpc("listing_series", { p_listing: id, p_days: 30 });
    if (error) return flash("Could not load the numbers.");
    setPerf({ id, rows: (data ?? []) as SeriesRow[] });
  }

  const perfUnit = units.find((u) => u.id === perf?.id);
  const perfStat = perf ? stat(perf.id) : null;
  const tile = (icon: React.ReactNode, label: string, value: string | number) => (
    <div className="rounded-card border border-line bg-card p-4 shadow-soft"><p className="flex items-center gap-1.5 text-xs font-bold text-muted">{icon}{label}</p><p className="mt-1 font-display text-2xl font-extrabold">{value}</p></div>
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">Your properties {verified && <BadgeCheck className="text-primary-dark" aria-label="Verified landlord" />}</h1>
        <Link href={appHref("/landlord/new")} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary-dark px-5 font-bold text-white"><Plus size={18} aria-hidden />Add a property</Link>
      </div>

      {!verified && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card bg-accent-soft p-4">
          <p className="flex items-start gap-2 text-sm"><ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
            {verification?.status === "pending" ? "Your documents are being reviewed." : verification?.status === "rejected" ? `Your last submission was not approved${verification.reason ? `: ${verification.reason}` : ""}. You can send new documents.` : "Get a verified badge so tenants trust your listings."}</p>
          {verification?.status !== "pending" && <Link href={appHref("/landlord/verify")} className={btn}>Get verified</Link>}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
        {tile(<Building2 size={14} aria-hidden />, "Properties", properties.length)}
        {tile(<Building2 size={14} aria-hidden />, "Vacant units", vacant)}
        {tile(<Eye size={14} aria-hidden />, "Views", totals.views)}
        {tile(<Heart size={14} aria-hidden />, "Saves", totals.saves)}
        {tile(<MessageCircle size={14} aria-hidden />, "Inquiries", totals.inquiries)}
        {tile(<MessageCircle size={14} aria-hidden />, "Unread chats", unread)}
      </div>
      {unread > 0 && <p className="mt-2 text-sm"><Link href={appHref("/chats")} className="font-semibold text-primary-dark underline">Open your chats</Link></p>}
      {msg && <p role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-white shadow-lift">{msg}</p>}

      {units.length === 0 ? (
        <div className="mt-10 rounded-card border border-dashed border-line p-10 text-center"><p className="font-bold">No units listed yet</p><p className="text-muted">Add your first property to start receiving inquiries.</p></div>
      ) : (
        <>
          <section className="mt-8"><h2 className="text-xl font-bold">How your units are doing</h2><div className="mt-3 rounded-card border border-line bg-card p-3 shadow-soft"><OverviewChart data={overview} /></div></section>

          {[...properties, { id: "", name: "Other units", area: null }].map((p) => {
            const list = units.filter((u) => (u.property_id ?? "") === p.id);
            if (!list.length) return null;
            return (
              <section key={p.id} className="mt-8">
                <h2 className="text-xl font-bold">{p.name}{p.area ? <span className="text-base font-medium text-muted"> · {p.area}</span> : null}</h2>
                <ul className="mt-3 space-y-3">
                  {list.map((u) => {
                    const s = stat(u.id);
                    const boosted = u.boosted_until && new Date(u.boosted_until) > new Date();
                    const dropped = hist.some((h) => h.listing_id === u.id && h.old_price != null && h.new_price < h.old_price && Date.now() - new Date(h.changed_at).getTime() < 14 * 864e5);
                    return (
                      <li key={u.id} className="rounded-card border border-line bg-card p-4 shadow-soft">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div><Link href={appHref(`/listing/${u.id}`)} className="text-lg font-bold hover:underline">{u.title}</Link>
                            <p className="text-sm text-muted">{formatKES(u.total_rent)} a month{u.sharing_allowed ? ` · sharing up to ${u.people_total}` : ""}</p></div>
                          <div className="flex flex-wrap gap-1.5">
                            <span className={cn("rounded-full px-3 py-1 text-xs font-extrabold", u.status === "published" ? "bg-primary-soft text-primary-dark" : "bg-line")}>{STATUS[u.status] ?? u.status}</span>
                            {boosted && <span className="rounded-full bg-accent px-3 py-1 text-xs font-extrabold">Boosted</span>}
                            {dropped && <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-extrabold text-red-700">Price dropped</span>}
                          </div>
                        </div>
                        <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-sm">
                          {[["Views", s.views], ["Saves", s.saves], ["Inquiries", s.inquiries], ["Messages", s.messages]].map(([k, v]) => <div key={k as string} className="rounded-xl bg-background py-2"><dt className="text-xs text-muted">{k}</dt><dd className="font-extrabold">{v}</dd></div>)}
                        </dl>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1 rounded-full border border-line bg-white" role="group" aria-label="Vacant units">
                            <button type="button" aria-label="One fewer vacant" onClick={() => u.units_vacant > 0 && update(u.id, { units_vacant: u.units_vacant - 1, ...(u.units_vacant - 1 === 0 ? { status: "filled" } : {}) })} className="size-11 text-lg font-bold">−</button>
                            <span className="min-w-20 text-center text-sm font-semibold">{u.units_vacant} vacant</span>
                            <button type="button" aria-label="One more vacant" onClick={() => update(u.id, { units_vacant: u.units_vacant + 1, ...(u.status === "filled" ? { status: "published" } : {}) })} className="size-11 text-lg font-bold">+</button>
                          </div>
                          <button type="button" onClick={() => setEditPrice({ id: u.id, value: u.total_rent })} className={btn}>Change price</button>
                          <button type="button" onClick={() => openPerf(u.id)} className={btn}><BarChart3 size={16} aria-hidden />Performance</button>
                          <button type="button" onClick={() => openPlaces(u.id)} className={btn}><MapPinned size={16} aria-hidden />Nearby places</button>
                          <Link href={appHref(`/landlord/boost/${u.id}`)} className={btn}><Rocket size={16} aria-hidden />Boost</Link>
                          {u.status === "published" ? <button type="button" onClick={() => update(u.id, { status: "paused" })} className={btn}>Pause</button> : (u.status === "paused" || u.status === "expired" || u.status === "filled") ? <button type="button" onClick={() => update(u.id, { status: "published", ...(u.units_vacant === 0 ? { units_vacant: 1 } : {}) })} className={btn}>Publish again</button> : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </>
      )}

      {editPrice && (
        <div role="dialog" aria-modal="true" aria-label="Change price" className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setEditPrice(null)}>
          <form onSubmit={(e) => { e.preventDefault(); savePrice(); }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-t-[24px] bg-white p-5 md:rounded-[24px]">
            <h2 className="text-xl font-extrabold">Change price</h2>
            <label htmlFor="np" className="text-sm font-bold">New monthly rent (KES)</label>
            <input id="np" type="number" inputMode="numeric" min={1000} step={500} autoFocus value={editPrice.value || ""} onChange={(e) => setEditPrice({ ...editPrice, value: Number(e.target.value) })} className="min-h-12 w-full rounded-2xl border border-line px-4 text-lg font-bold" />
            <p className="text-sm text-muted">Lowering the price shows a “Price dropped” badge for two weeks. Every change is kept in the price history.</p>
            <div className="flex gap-2"><button type="button" onClick={() => setEditPrice(null)} className="min-h-12 flex-1 rounded-full border border-line font-bold">Cancel</button><button className="min-h-12 flex-1 rounded-full bg-primary-dark font-bold text-white">Save price</button></div>
          </form>
        </div>
      )}

      {placesFor && (
        <div role="dialog" aria-modal="true" aria-label="Nearby places" className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setPlacesFor(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[92dvh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-[24px] bg-white p-5 md:rounded-[24px]">
            <h2 className="text-xl font-extrabold">Nearby places</h2>
            <PlacesEditor lat={placesFor.lat} lng={placesFor.lng} places={placesFor.places} onChange={(p) => setPlacesFor({ ...placesFor, places: p })} />
            <div className="flex gap-2"><button type="button" onClick={() => setPlacesFor(null)} className="min-h-12 flex-1 rounded-full border border-line font-bold">Close</button>
              <button type="button" onClick={async () => { const e = await savePlaces(supabase, placesFor.id, placesFor.places); flash(e ? "Could not save places." : "Places saved."); if (!e) setPlacesFor(null); }} className="min-h-12 flex-1 rounded-full bg-primary-dark font-bold text-white">Save places</button></div>
          </div>
        </div>
      )}

      {perf && perfUnit && perfStat && (
        <div role="dialog" aria-modal="true" aria-label="Performance" className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setPerf(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[92dvh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-[24px] bg-white p-5 md:rounded-[24px]">
            <h2 className="text-xl font-extrabold">{perfUnit.title}</h2>
            <p className="text-sm text-muted">Last 30 days. Conversion is the share of views that turned into an inquiry: <b>{perfStat.views ? `${((perfStat.inquiries / perfStat.views) * 100).toFixed(1)}%` : "no views yet"}</b> over the listing&apos;s lifetime.</p>
            <SeriesChart data={perf.rows} />
            <h3 className="font-bold">Price history</h3>
            <ul className="space-y-1 text-sm">{hist.filter((h) => h.listing_id === perf.id).map((h, i) => <li key={i} className="flex justify-between rounded-xl bg-background px-3 py-2"><span>{new Date(h.changed_at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</span><span className="font-semibold">{h.old_price != null ? `${formatKES(h.old_price)} → ` : "Listed at "}{formatKES(h.new_price)}</span></li>)}</ul>
            <button type="button" onClick={() => setPerf(null)} className="min-h-12 w-full rounded-full border border-line font-bold">Close</button>
          </div>
        </div>
      )}
    </main>
  );
}
