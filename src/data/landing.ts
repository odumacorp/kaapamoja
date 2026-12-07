/**
 * Landing page data. Reads public data with the anonymous key, so the page can be
 * statically rendered and refreshed every few minutes. If the database is not
 * connected or has nothing yet, sections that need real data simply stay empty or hidden.
 */
import { createClient } from "@supabase/supabase-js";
import { supabaseConfigured } from "@/lib/supabase/env";

export type PublicListing = {
  id: string; title: string; area: string; lat: number; lng: number; pricePerPerson: number;
  houseType: string; spotsOpen: number; boosted: boolean; photo: string | null;
};
export type Faq = { q: string; a: string };
export type Testimonial = { name: string; role: string; quote: string };
export type LandingSettings = { statsThreshold: { rooms: number; areas: number }; showStoreBadges: boolean };

const HOUSE: Record<string, string> = { bedsitter: "Bedsitter", studio: "Studio", "1br": "1BR", "2br": "2BR", "3br_plus": "3BR+", maisonette: "Maisonette" };
const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });

type Row = { id: string; title: string; area: string | null; lat: number; lng: number; price_from: number; house: string | null; spots_open: number; boosted: boolean; featured: boolean; cover_url: string | null };

async function fetchActive(limit: number): Promise<PublicListing[]> {
  if (!supabaseConfigured) return [];
  try {
    const { data } = await db().rpc("search_listings", { p_sort: "newest", p_limit: limit });
    return ((data ?? []) as Row[]).map((r) => ({
      id: r.id, title: r.title, area: r.area ?? "", lat: r.lat, lng: r.lng, pricePerPerson: r.price_from,
      houseType: HOUSE[r.house ?? ""] ?? "", spotsOpen: r.spots_open, boosted: r.boosted || r.featured, photo: r.cover_url,
    }));
  } catch {
    return [];
  }
}

export async function getLandingSettings(): Promise<LandingSettings> {
  const fallback = { statsThreshold: { rooms: 50, areas: 8 }, showStoreBadges: false };
  if (!supabaseConfigured) return fallback;
  try {
    const { data } = await db().from("app_settings").select("key, value").in("key", ["stats_threshold", "show_store_badges"]);
    const m = new Map((data ?? []).map((r) => [r.key, r.value]));
    return { statsThreshold: (m.get("stats_threshold") as LandingSettings["statsThreshold"]) ?? fallback.statsThreshold, showStoreBadges: m.get("show_store_badges") === true };
  } catch {
    return fallback;
  }
}

export async function getFeaturedListings(limit = 8): Promise<PublicListing[]> {
  const all = await fetchActive(60);
  return [...all].sort((a, b) => Number(b.boosted) - Number(a.boosted)).slice(0, limit);
}

export async function getMapPreviewListings(): Promise<PublicListing[]> {
  return (await fetchActive(40)).slice(0, 14);
}

export async function getLiveStats() {
  const all = await fetchActive(1000);
  return { rooms: all.length, areas: new Set(all.map((l) => l.area).filter(Boolean)).size };
}

export async function getTestimonials(): Promise<Testimonial[]> {
  if (!supabaseConfigured) return [];
  try {
    const { data } = await db().from("testimonials").select("name, role, quote").eq("published", true).limit(6);
    return (data ?? []).map((t) => ({ name: t.name, role: t.role ?? "", quote: t.quote }));
  } catch {
    return [];
  }
}

const defaultFaqs: Faq[] = [
  { q: "Is Kaa Pamoja free to use?", a: "Yes. Searching, posting a room and chatting are free. Landlords can pay to boost a listing so more people see it." },
  { q: "How do I know a listing is real?", a: "Look for the verified badge. Hosts can verify their phone and ID, and landlords can verify their documents. You can also report anything that looks wrong." },
  { q: "Can I see the exact address?", a: "Pins show an approximate area by default. The host decides when to share the exact address, usually once you both agree to meet." },
  { q: "Should I pay a deposit before I view the house?", a: "No. Never pay before you have seen the house and met the people you would live with." },
  { q: "How does the rent split work?", a: "The host chooses an equal split, a split by room, or custom shares. You see your exact amount on the listing before you message anyone." },
  { q: "Who runs Kaa Pamoja?", a: "Kaa Pamoja is a product of Oduma Corp." },
];

/** Admin-edited questions when there are any, otherwise the defaults above. */
export async function getFaqs(): Promise<Faq[]> {
  if (!supabaseConfigured) return defaultFaqs;
  try {
    const { data } = await db().from("faqs").select("question, answer").eq("published", true).order("position");
    return data && data.length ? data.map((f) => ({ q: f.question, a: f.answer })) : defaultFaqs;
  } catch {
    return defaultFaqs;
  }
}

export type LandingContent = { heroTitle?: string; heroSub?: string; areas: string[]; tips: string[] };

/** Text the admin has edited. Anything left blank falls back to the built-in copy. */
export async function getLandingContent(): Promise<LandingContent> {
  const empty: LandingContent = { areas: [], tips: [] };
  if (!supabaseConfigured) return empty;
  try {
    const { data } = await db().from("landing_content").select("key, value");
    const m = new Map((data ?? []).map((r) => [r.key, r.value]));
    const hero = m.get("hero") as { title?: string; subtitle?: string } | undefined;
    return { heroTitle: hero?.title || undefined, heroSub: hero?.subtitle || undefined, areas: (m.get("featured_areas") as string[]) ?? [], tips: (m.get("safety_tips") as string[]) ?? [] };
  } catch {
    return empty;
  }
}

export async function getSupportEmail(fallback: string): Promise<string> {
  if (!supabaseConfigured) return fallback;
  try {
    const { data } = await db().from("app_settings").select("value").eq("key", "brand_overrides").maybeSingle();
    return (data?.value as { support_email?: string } | undefined)?.support_email || fallback;
  } catch {
    return fallback;
  }
}
