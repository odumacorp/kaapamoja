"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as maplibregl from "maplibre-gl";
import { Box, List, LocateFixed, Map as MapIcon, Pencil, Search, SlidersHorizontal, Users, X, BookmarkPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";
import { activeFilterCount, defaultFilters, parseQuery, toRpc, type Filters, type Result } from "@/lib/search/types";
import { matchScore, type Seeker } from "@/lib/search/match";
import { appHref } from "@/config/brand";
import { cn } from "@/lib/utils";
import { CardSkeleton, ListingCard } from "./ListingCard";
import { FilterSheet } from "./FilterSheet";
import { DrawOverlay } from "./DrawOverlay";
import type { SeekerCircle } from "@/components/map/MapCanvas";
import { SearchScene } from "@/components/illustrations/Scenes";

const MapCanvas = dynamic(() => import("@/components/map/MapCanvas"), { ssr: false, loading: () => <div className="size-full animate-pulse bg-line" /> });

type Me = { id: string; active_mode: string; seeker: Seeker } | null;
const bar = "min-h-11 rounded-full border border-line bg-white px-3.5 text-sm font-semibold shadow-soft hover:bg-primary-soft";

export function MapApp({ initialQ }: { initialQ: string }) {
  const router = useRouter();
  const [f, setF] = useState<Filters>({ ...defaultFilters, ...parseQuery(initialQ) });
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<"map" | "list">("map");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [moved, setMoved] = useState<[number, number, number, number] | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [tilt, setTilt] = useState(false);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locMsg, setLocMsg] = useState("");
  const [me, setMe] = useState<Me>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [people, setPeople] = useState(false);
  const [seekers, setSeekers] = useState<SeekerCircle[]>([]);
  const [fitKey, setFitKey] = useState("0");
  const [toast, setToast] = useState("");
  const mapRef = useRef<maplibregl.Map | null>(null);
  const supabase = useMemo(() => (supabaseConfigured ? createClient() : null), []);
  const set = useCallback((p: Partial<Filters>) => setF((x) => ({ ...x, ...p })), []);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2500); };

  // Who is looking: profile, favourites and move-in date feed the match score.
  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: p }, { data: sp }, { data: fav }] = await Promise.all([
        supabase.from("profiles").select("id, active_mode, budget_max, gender, habits").eq("id", user.id).single(),
        supabase.from("seeker_posts").select("move_in").eq("user_id", user.id).eq("active", true).order("created_at", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("favourites").select("listing_id").eq("user_id", user.id),
      ]);
      if (p) setMe({ id: p.id, active_mode: p.active_mode, seeker: { budget_max: p.budget_max, gender: p.gender, habits: p.habits ?? {}, move_in: sp?.move_in ?? null } });
      setSaved(new Set((fav ?? []).map((x) => x.listing_id)));
    })();
  }, [supabase]);

  // Search. Filters change often while typing or sliding, so wait a moment.
  const searchTrigger = useRef<"filters" | "area">("filters");
  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("search_listings", toRpc(f, userLoc));
      if (error) { setError("We could not load rooms. Check your connection and try again."); setResults([]); }
      else { setError(""); setResults((data ?? []) as Result[]); if (searchTrigger.current === "filters") setFitKey(String(Date.now())); }
      searchTrigger.current = "filters";
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [f, userLoc, supabase]);

  useEffect(() => {
    if (!people || !supabase) { setSeekers([]); return; }
    supabase.from("seeker_posts").select("id, areas, budget_max").eq("active", true).limit(100).then(({ data }) => {
      setSeekers((data ?? []).flatMap((s) => ((s.areas ?? []) as { lat: number; lng: number; name: string }[]).map((a, i) => ({ id: `${s.id}${i}`, lat: a.lat, lng: a.lng, label: a.name }))));
    });
  }, [people, supabase]);

  async function toggleSave(id: string) {
    if (!supabase) return;
    if (!me) { router.push(`${appHref("/sign-in")}?next=${encodeURIComponent(location.pathname + location.search)}`); return; }
    const was = saved.has(id);
    setSaved((s) => { const n = new Set(s); if (was) n.delete(id); else n.add(id); return n; });
    const { error } = was ? await supabase.from("favourites").delete().eq("user_id", me.id).eq("listing_id", id) : await supabase.from("favourites").insert({ user_id: me.id, listing_id: id });
    if (error) { setSaved((s) => { const n = new Set(s); if (was) n.add(id); else n.delete(id); return n; }); flash("Could not update saved rooms."); }
  }

  async function saveSearch() {
    if (!supabase) return;
    if (!me) { router.push(`${appHref("/sign-in")}?next=${encodeURIComponent(location.pathname + location.search)}`); return; }
    const { bbox: _b, ...rest } = f; void _b;
    const { error } = await supabase.from("saved_searches").insert({ user_id: me.id, name: f.q || f.area || f.near?.label || "My search", filters: rest, alerts: true });
    flash(error ? "Could not save this search." : "Search saved. We will tell you about new matches.");
  }

  function nearMe() {
    if (!navigator.geolocation) return setLocMsg("Your browser cannot share your location.");
    setLocMsg("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (p) => { const l = { lat: p.coords.latitude, lng: p.coords.longitude }; setUserLoc(l); set({ near: { label: "Near me", ...l, radiusKm: 5 }, sort: "closest", bbox: null }); setLocMsg(""); },
      () => setLocMsg("We could not get your location. Allow location access and try again."),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  const scored = useMemo(() => results.map((l) => ({ l, m: matchScore(l, me?.seeker ?? null) })), [results, me]);
  const sel = scored.find((x) => x.l.id === selected);
  const count = activeFilterCount(f);
  const isHost = me?.active_mode === "host";

  const list = (
    <div className="space-y-3 pb-24 md:pb-6">
      {loading && Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)}
      {!loading && error && <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!loading && !error && scored.length === 0 && (
        <div className="py-10 text-center"><div className="mx-auto w-48"><SearchScene /></div><p className="mt-3 font-bold">No rooms match yet</p><p className="text-sm text-muted">Try a bigger budget, or clear a filter. You can also save this search and we will tell you when one appears.</p>
          <div className="mt-3 flex justify-center gap-2"><button type="button" className={bar} onClick={() => setF({ ...defaultFilters })}>Clear filters</button><button type="button" className={bar} onClick={saveSearch}>Save this search</button></div></div>
      )}
      {!loading && scored.map(({ l, m }) => <ListingCard key={l.id} l={l} match={m} saved={saved.has(l.id)} onSave={toggleSave} selected={l.id === selected} onHover={(id) => id && setSelected(id)} />)}
    </div>
  );

  return (
    <div className="relative h-[calc(100dvh-5rem)] md:grid md:h-dvh md:grid-cols-[440px_1fr]">
      {/* Results: left column on desktop, switchable on mobile */}
      <section aria-label="Results" className={cn("flex min-h-0 flex-col bg-background md:flex md:border-r md:border-line", view === "list" ? "absolute inset-0 z-30 flex md:static md:z-auto" : "hidden")}>
        <div className="space-y-2 border-b border-line p-3">
          <form role="search" onSubmit={(e) => { e.preventDefault(); setF((x) => ({ ...x, ...defaultFilters, ...parseQuery(x.q), q: x.q, sort: parseQuery(x.q).sort ?? "newest" })); }} className="flex items-center gap-2 rounded-full border border-line bg-white p-1 pl-4 shadow-soft">
            <Search size={18} className="text-muted" aria-hidden />
            <label htmlFor="mq" className="sr-only">Search an area or campus</label>
            <input id="mq" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Area or campus, e.g. Kilimani" className="min-h-11 min-w-0 flex-1 bg-transparent outline-none" />
            {f.q && <button type="button" aria-label="Clear search" onClick={() => setF({ ...defaultFilters })} className="grid size-11 place-items-center"><X size={16} /></button>}
          </form>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button type="button" onClick={() => setFiltersOpen(true)} className={cn(bar, "inline-flex shrink-0 items-center gap-1.5")}><SlidersHorizontal size={16} aria-hidden />Filters{count > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary-dark text-[11px] text-white">{count}</span>}</button>
            <label className="sr-only" htmlFor="sort">Sort by</label>
            <select id="sort" value={f.sort} onChange={(e) => set({ sort: e.target.value as Filters["sort"] })} className={cn(bar, "shrink-0")}><option value="newest">Newest</option><option value="cheapest">Cheapest share</option><option value="closest">Closest</option></select>
            <button type="button" onClick={nearMe} className={cn(bar, "inline-flex shrink-0 items-center gap-1.5")}><LocateFixed size={16} aria-hidden />Near me</button>
            <button type="button" onClick={saveSearch} className={cn(bar, "inline-flex shrink-0 items-center gap-1.5")}><BookmarkPlus size={16} aria-hidden />Save</button>
          </div>
          {locMsg && <p role="status" className="text-sm text-muted">{locMsg}</p>}
          <p className="text-sm text-muted" aria-live="polite">{loading ? "Searching…" : `${results.length} room${results.length === 1 ? "" : "s"}`}{f.near ? ` near ${f.near.label}` : f.area ? ` in ${f.area}` : ""}</p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">{list}</div>
      </section>

      {/* Map */}
      <section aria-label="Map" className="relative size-full">
        <MapCanvas listings={results} selectedId={selected} onSelect={setSelected} onUserMove={(b) => setMoved(b)} fitKey={fitKey} userLoc={userLoc} seekers={seekers} zone={f.polygon} tilt={tilt} mapRef={mapRef} />

        <div className="absolute left-3 top-3 z-10 flex max-w-[calc(100%-70px)] flex-wrap gap-2 md:hidden">
          <button type="button" onClick={() => setFiltersOpen(true)} className={cn(bar, "inline-flex items-center gap-1.5")}><SlidersHorizontal size={16} aria-hidden />Filters{count > 0 && ` (${count})`}</button>
          <button type="button" onClick={nearMe} className={cn(bar, "inline-flex items-center gap-1.5")}><LocateFixed size={16} aria-hidden />Near me</button>
        </div>
        <div className="absolute bottom-[200px] left-3 z-10 flex flex-col gap-2 md:bottom-6">
          <button type="button" aria-pressed={drawing} onClick={() => setDrawing(true)} className={cn(bar, "inline-flex items-center gap-1.5")}><Pencil size={16} aria-hidden />Draw zone</button>
          {f.polygon && <button type="button" onClick={() => set({ polygon: null })} className={cn(bar, "inline-flex items-center gap-1.5")}><X size={16} aria-hidden />Clear zone</button>}
          <button type="button" aria-pressed={tilt} onClick={() => setTilt((t) => !t)} className={cn(bar, "inline-flex items-center gap-1.5", tilt && "bg-primary-soft")}><Box size={16} aria-hidden />3D tilt</button>
          {isHost && <button type="button" aria-pressed={people} onClick={() => setPeople((p) => !p)} className={cn(bar, "inline-flex items-center gap-1.5", people && "bg-lavender/40")}><Users size={16} aria-hidden />People looking</button>}
        </div>

        {moved && !drawing && (
          <button type="button" onClick={() => { searchTrigger.current = "area"; set({ bbox: moved, near: null }); setMoved(null); }} className="absolute left-1/2 top-16 z-10 min-h-11 -translate-x-1/2 rounded-full bg-primary-dark px-5 text-sm font-bold text-white shadow-lift md:top-4">Search this area</button>
        )}
        {f.bbox && <button type="button" onClick={() => { set({ bbox: null }); }} className="absolute left-1/2 top-28 z-10 min-h-11 -translate-x-1/2 rounded-full bg-white px-4 text-sm font-semibold shadow-lift md:top-16">Showing this area only · Clear</button>}
        {drawing && <DrawOverlay mapRef={mapRef} onCancel={() => setDrawing(false)} onDone={(poly) => { setDrawing(false); set({ polygon: poly, bbox: null }); }} />}

        {/* Mobile: swipeable cards along the bottom */}
        <div className="absolute inset-x-0 bottom-0 z-10 md:hidden">
          {sel ? (
            <div className="mx-3 mb-3"><ListingCard l={sel.l} match={sel.m} saved={saved.has(sel.l.id)} onSave={toggleSave} selected layout="row" /></div>
          ) : (
            <ul className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-3 [scrollbar-width:none]" aria-label="Rooms, swipe to browse">
              {scored.slice(0, 20).map(({ l, m }) => <li key={l.id} className="shrink-0"><ListingCard l={l} match={m} saved={saved.has(l.id)} onSave={toggleSave} layout="tile" onHover={undefined} /></li>)}
            </ul>
          )}
        </div>
        {/* Desktop: preview card for the selected pin */}
        {sel && <div className="absolute bottom-6 right-6 z-10 hidden w-[360px] md:block"><ListingCard l={sel.l} match={sel.m} saved={saved.has(sel.l.id)} onSave={toggleSave} selected /></div>}

        <button type="button" onClick={() => setView(view === "map" ? "list" : "map")} className="absolute left-1/2 top-3 z-40 inline-flex min-h-11 -translate-x-1/2 items-center gap-1.5 rounded-full bg-foreground px-5 text-sm font-bold text-white shadow-lift md:hidden" style={view === "list" ? { top: "auto", bottom: "1rem" } : undefined}>
          {view === "map" ? <><List size={16} aria-hidden />List</> : <><MapIcon size={16} aria-hidden />Map</>}
        </button>
      </section>

      {filtersOpen && <FilterSheet f={f} set={set} onClose={() => setFiltersOpen(false)} count={results.length} />}
      {toast && <p role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-white shadow-lift">{toast}</p>}
      {!supabaseConfigured && <p className="absolute inset-x-4 top-4 z-50 rounded-2xl bg-accent-soft p-3 text-sm">Rooms will appear once the database is connected.</p>}
      <Link href={appHref("/looking")} className={cn(bar, "absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 items-center md:inline-flex")}>I am looking for a room</Link>
    </div>
  );
}
