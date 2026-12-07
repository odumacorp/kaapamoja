export type Place = { label: string; lat: number; lng: number; area: string };

type NominatimItem = { display_name: string; lat: string; lon: string; address?: Record<string, string> };

const areaOf = (a?: Record<string, string>) =>
  a?.neighbourhood ?? a?.suburb ?? a?.quarter ?? a?.village ?? a?.town ?? a?.city_district ?? a?.city ?? "";

/** Address search limited to Kenya, via OpenStreetMap's Nominatim. Call sparingly (debounced). */
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=ke&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal, headers: { "Accept-Language": "en" } });
  if (!res.ok) return [];
  const items = (await res.json()) as NominatimItem[];
  return items.map((i) => ({ label: i.display_name, lat: Number(i.lat), lng: Number(i.lon), area: areaOf(i.address) }));
}

export async function reverseArea(lat: number, lng: number): Promise<{ area: string; address: string }> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=16&lat=${lat}&lon=${lng}`, { headers: { "Accept-Language": "en" } });
    if (!res.ok) return { area: "", address: "" };
    const j = (await res.json()) as NominatimItem;
    return { area: areaOf(j.address), address: j.display_name ?? "" };
  } catch {
    return { area: "", address: "" };
  }
}

export const NAIROBI: [number, number] = [36.8219, -1.2921];
