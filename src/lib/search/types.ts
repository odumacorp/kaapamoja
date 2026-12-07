import type { HOUSE } from "@/lib/listing/types";

export type Result = {
  id: string; owner_id: string; title: string; area: string | null; lat: number; lng: number;
  price_from: number; total_rent: number; people_total: number; spots_open: number;
  house: (typeof HOUSE)[number] | null; furnished: boolean; available_from: string | null;
  gender_pref: "any" | "women" | "men" | "mixed"; rules: Record<string, boolean>;
  boosted: boolean; featured: boolean; created_at: string; cover_url: string | null; cover_blur: string | null;
  host_verified: boolean; price_dropped: boolean; distance_km: number | null;
};

export type Filters = {
  q: string;
  maxPrice: number | null;
  area: string | null;
  gender: "any" | "women" | "men" | null;
  minOpen: number | null;
  house: string[];
  furnished: boolean | null;
  moveIn: string | null;
  noSmoking: boolean;
  petsOk: boolean;
  verified: boolean;
  sort: "newest" | "cheapest" | "closest";
  /** Distance from a named place (campus, workplace) or from the user's location. */
  near: { label: string; lat: number; lng: number; radiusKm: number } | null;
  bbox: [number, number, number, number] | null;
  polygon: GeoJSON.Polygon | null;
};

export const defaultFilters: Filters = {
  q: "", maxPrice: null, area: null, gender: null, minOpen: null, house: [], furnished: null, moveIn: null,
  noSmoking: false, petsOk: false, verified: false, sort: "newest", near: null, bbox: null, polygon: null,
};

export function activeFilterCount(f: Filters) {
  return [f.maxPrice, f.area, f.gender, f.minOpen, f.house.length || null, f.furnished, f.moveIn, f.noSmoking || null, f.petsOk || null, f.verified || null, f.near, f.polygon].filter((x) => x != null).length;
}

/** Well-known places people search near. Coordinates are approximate gate or centre points. */
export const PLACES = [
  { label: "JKUAT", aliases: ["jkuat", "juja campus"], lat: -1.0912, lng: 37.0126 },
  { label: "Kenyatta University", aliases: ["ku", "kenyatta"], lat: -1.1795, lng: 36.9335 },
  { label: "University of Nairobi", aliases: ["uon", "university of nairobi"], lat: -1.2794, lng: 36.817 },
  { label: "Strathmore University", aliases: ["strathmore"], lat: -1.3096, lng: 36.8126 },
  { label: "USIU-Africa", aliases: ["usiu"], lat: -1.2186, lng: 36.8789 },
  { label: "Westlands town", aliases: ["sarit", "westlands town"], lat: -1.2676, lng: 36.8108 },
  { label: "Nairobi CBD", aliases: ["cbd", "town"], lat: -1.2864, lng: 36.8172 },
  { label: "Upper Hill", aliases: ["upper hill", "upperhill"], lat: -1.2989, lng: 36.8157 },
] as const;

/** Turns the hero search text into either a place ("near JKUAT") or an area name ("Kilimani"). */
export function parseQuery(q: string): Partial<Filters> {
  const t = q.trim().toLowerCase().replace(/^near\s+/, "");
  if (!t) return {};
  const place = PLACES.find((p) => p.label.toLowerCase() === t || p.aliases.some((a) => a === t));
  if (place) return { q, near: { label: place.label, lat: place.lat, lng: place.lng, radiusKm: 5 }, sort: "closest" };
  return { q, area: q.trim().replace(/^near\s+/i, "") };
}

export function toRpc(f: Filters, userCenter: { lat: number; lng: number } | null) {
  const c = f.near ?? (f.sort === "closest" && userCenter ? { ...userCenter, radiusKm: 0 } : null);
  return {
    p_bbox: f.bbox, p_center: c ? [c.lng, c.lat] : null, p_radius_km: f.near ? f.near.radiusKm : null,
    p_polygon: f.polygon ? JSON.stringify(f.polygon) : null, p_max_price: f.maxPrice, p_area: f.area,
    p_gender: f.gender && f.gender !== "any" ? f.gender : null, p_min_open: f.minOpen,
    p_house: f.house.length ? f.house : null, p_furnished: f.furnished, p_move_in: f.moveIn,
    p_no_smoking: f.noSmoking, p_pets: f.petsOk, p_verified: f.verified, p_sort: f.sort,
  };
}
