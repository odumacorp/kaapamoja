export const PLACE_CATEGORIES = [
  { id: "supermarket", label: "Supermarket" },
  { id: "shop", label: "Shop" },
  { id: "market", label: "Market" },
  { id: "matatu_stage", label: "Matatu stage" },
  { id: "main_road", label: "Main road" },
  { id: "school", label: "School or university" },
  { id: "hospital", label: "Hospital or clinic" },
  { id: "bank", label: "Bank or M-Pesa agent" },
  { id: "worship", label: "Place of worship" },
  { id: "gym", label: "Gym" },
] as const;
export type PlaceCategory = (typeof PLACE_CATEGORIES)[number]["id"];

export type NearbyPlace = { category: PlaceCategory; name: string; lat: number; lng: number; note: string; source: "osm" | "owner" };

export const AMENITIES = [["parking", "Parking"], ["water_tank", "Water tank"], ["backup_power", "Backup power"], ["cctv", "CCTV"], ["lift", "Lift"], ["wifi_ready", "Wi-Fi ready"], ["security", "Security"]] as const;

const WALK_M_PER_MIN = 80;

export function distanceM(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const walkNote = (m: number) => (m < 100 ? "next door" : `${Math.max(1, Math.round(m / WALK_M_PER_MIN))} min walk`);

type Tags = Record<string, string>;
function classify(t: Tags): PlaceCategory | null {
  if (t.shop === "supermarket") return "supermarket";
  if (t.shop === "money_transfer" || /m-?pesa/i.test(`${t.name ?? ""} ${t.operator ?? ""}`) || t.amenity === "bank" || t.amenity === "atm") return "bank";
  if (t.shop) return "shop";
  if (t.amenity === "marketplace") return "market";
  if (t.amenity === "bus_station" || t.public_transport === "station" || t.highway === "bus_stop") return "matatu_stage";
  if (["school", "university", "college"].includes(t.amenity)) return "school";
  if (["hospital", "clinic"].includes(t.amenity)) return "hospital";
  if (t.amenity === "place_of_worship") return "worship";
  if (t.leisure === "fitness_centre") return "gym";
  return null;
}

/** Looks up places around a point from OpenStreetMap (Overpass). Keeps the closest few of each kind. */
export async function fetchNearby(lat: number, lng: number, radius = 900, signal?: AbortSignal): Promise<NearbyPlace[]> {
  const q = `[out:json][timeout:25];(
    nwr(around:${radius},${lat},${lng})["shop"];
    nwr(around:${radius},${lat},${lng})["amenity"~"^(marketplace|bus_station|school|university|college|hospital|clinic|place_of_worship|bank|atm)$"];
    nwr(around:${radius},${lat},${lng})["public_transport"="station"];
    nwr(around:${radius},${lat},${lng})["highway"="bus_stop"];
    nwr(around:${radius},${lat},${lng})["leisure"="fitness_centre"];
    way(around:${radius},${lat},${lng})["highway"~"^(trunk|primary|secondary)$"]["name"];
  );out center 200;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: q }), signal });
  if (!res.ok) throw new Error("overpass_failed");
  const json = (await res.json()) as { elements: { lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags }[] };

  const out: (NearbyPlace & { d: number })[] = [];
  for (const el of json.elements) {
    const t = el.tags ?? {};
    const pLat = el.lat ?? el.center?.lat, pLng = el.lon ?? el.center?.lon;
    if (pLat == null || pLng == null) continue;
    const isRoad = ["trunk", "primary", "secondary"].includes(t.highway);
    const category = isRoad ? "main_road" : classify(t);
    const name = t.name ?? t["name:en"];
    if (!category || !name) continue;
    const d = distanceM(lat, lng, pLat, pLng);
    out.push({ category, name, lat: pLat, lng: pLng, note: walkNote(d), source: "osm", d });
  }
  out.sort((a, b) => a.d - b.d);
  // Keep the closest three of each kind, and drop repeats of the same name.
  const seen = new Set<string>();
  const perCat: Record<string, number> = {};
  return out.filter((p) => {
    const k = `${p.category}:${p.name.toLowerCase()}`;
    if (seen.has(k) || (perCat[p.category] ?? 0) >= 3) return false;
    seen.add(k); perCat[p.category] = (perCat[p.category] ?? 0) + 1;
    return true;
  }).map(({ d: _d, ...p }) => { void _d; return p; });
}
