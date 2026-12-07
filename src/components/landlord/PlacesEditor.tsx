"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { distanceM, fetchNearby, PLACE_CATEGORIES, walkNote, type NearbyPlace, type PlaceCategory } from "@/lib/landlord/places";
import type { SupabaseClient } from "@supabase/supabase-js";

const PinPicker = dynamic(() => import("@/components/map/PinPicker"), { ssr: false, loading: () => <div className="h-72 animate-pulse rounded-card bg-line" /> });
const field = "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm";

export async function savePlaces(supabase: SupabaseClient, listingId: string, places: NearbyPlace[]) {
  await supabase.from("nearby_places").delete().eq("listing_id", listingId);
  if (!places.length) return null;
  const { error } = await supabase.from("nearby_places").insert(places.map((p) => ({
    listing_id: listingId, category: p.category, name: p.name, note: p.note || null, source: p.source,
    location: `SRID=4326;POINT(${p.lng} ${p.lat})`,
  })));
  return error;
}

export function PlacesEditor({ lat, lng, places, onChange }: { lat: number; lng: number; places: NearbyPlace[]; onChange: (p: NearbyPlace[]) => void }) {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [cat, setCat] = useState<PlaceCategory>("shop");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);

  async function load() {
    setLoading(true); setMsg("");
    try {
      const found = await fetchNearby(lat, lng);
      const mine = places.filter((p) => p.source === "owner");
      onChange([...mine, ...found]);
      setMsg(found.length ? `Found ${found.length} places nearby. Remove any you do not want, or edit the notes.` : "Nothing found nearby. You can add places yourself.");
    } catch { setMsg("We could not reach the map data service. Try again in a moment, or add places yourself."); }
    setLoading(false);
  }

  function add() {
    if (!name.trim() || !pin) return;
    const d = distanceM(lat, lng, pin.lat, pin.lng);
    onChange([{ category: cat, name: name.trim(), lat: pin.lat, lng: pin.lng, note: note.trim() || walkNote(d), source: "owner" }, ...places]);
    setName(""); setNote(""); setPin(null); setAdding(false);
  }

  const upd = (i: number, p: Partial<NearbyPlace>) => onChange(places.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const label = (id: string) => PLACE_CATEGORIES.find((c) => c.id === id)?.label ?? id;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary-dark px-5 text-sm font-bold text-white disabled:opacity-60"><RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden />{places.some((p) => p.source === "osm") ? "Refresh from map" : "Find nearby places"}</button>
        <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-bold"><Plus size={16} aria-hidden />Add my own</button>
      </div>
      {msg && <p role="status" className="mt-2 text-sm text-muted">{msg}</p>}

      {adding && (
        <div className="mt-3 space-y-2 rounded-card border border-line bg-background p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <div><label htmlFor="pn" className="text-xs font-bold">Name</label><input id="pn" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Naivas" className={field} /></div>
            <div><label htmlFor="pc" className="text-xs font-bold">Kind</label><select id="pc" value={cat} onChange={(e) => setCat(e.target.value as PlaceCategory)} className={field}>{PLACE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
          </div>
          <div><label htmlFor="pt" className="text-xs font-bold">Note (optional)</label><input id="pt" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 3 min walk" className={field} /></div>
          <p className="text-xs text-muted">Tap the map where it is.</p>
          <PinPicker lat={pin?.lat ?? lat} lng={pin?.lng ?? lng} onChange={(a, b) => setPin({ lat: a, lng: b })} showApprox={false} />
          <button type="button" onClick={add} disabled={!name.trim() || !pin} className="min-h-11 rounded-full bg-foreground px-5 text-sm font-bold text-white disabled:opacity-50">Add place</button>
        </div>
      )}

      {places.length > 0 && (
        <ul className="mt-4 space-y-2">
          {places.map((p, i) => (
            <li key={`${p.name}${i}`} className="flex flex-wrap items-center gap-2 rounded-2xl bg-background p-2 pl-3">
              <span className="min-w-28 flex-1"><span className="block text-sm font-bold">{p.name}</span><span className="text-xs text-muted">{label(p.category)}{p.source === "owner" ? " · added by you" : ""}</span></span>
              <label className="sr-only" htmlFor={`note${i}`}>Note for {p.name}</label>
              <input id={`note${i}`} value={p.note} onChange={(e) => upd(i, { note: e.target.value })} className={`${field} w-40`} />
              <button type="button" aria-label={`Remove ${p.name}`} onClick={() => onChange(places.filter((_, j) => j !== i))} className="grid size-11 place-items-center rounded-full hover:bg-red-50"><Trash2 size={16} className="text-red-700" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
