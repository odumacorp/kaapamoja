import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, MapPin, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { Gallery } from "@/components/listing/Gallery";
import { ContactButtons, ReportButton, ShareButtons, ViewCounter } from "@/components/listing/Actions";
import { Donut, SHARE_COLORS } from "@/components/ui/Donut";
import { computeShares } from "@/lib/listing/split";
import { HOUSE_LABEL, RULES, UTILITIES, type Room } from "@/lib/listing/types";
import { formatKES } from "@/lib/utils";
import { brand } from "@/config/brand";
import { FloorPlan } from "@/components/listing/FloorPlan";
import { AreaMapLazy } from "@/components/map/AreaMapLazy";

async function load(id: string) {
  if (!supabaseConfigured || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: l } = await supabase.from("listings_view").select("*").eq("id", id).maybeSingle();
  if (!l) return null;
  const [{ data: photos }, { data: host }, { data: places }, { data: { user } }] = await Promise.all([
    supabase.from("listing_photos").select("url, blur_data").eq("listing_id", id).order("position"),
    supabase.from("profiles").select("id, first_name, age_range, occupation, campus, bio, habits, phone_verified, id_verified, landlord_verified").eq("id", l.owner_id).single(),
    supabase.from("nearby_places_view").select("name, category, note, lat, lng").eq("listing_id", id),
    supabase.auth.getUser(),
  ]);
  return { l, photos: photos ?? [], host, places: places ?? [], user };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await load((await params).id);
  if (!r) return { title: "Listing" };
  const per = Math.round(r.l.total_rent / r.l.people_total);
  const title = `${r.l.title}: ${formatKES(per)} per person`;
  const desc = `${HOUSE_LABEL[r.l.house as keyof typeof HOUSE_LABEL] ?? "Room"} in ${r.l.area}, shared with ${r.l.people_total - r.l.spots_open} on Kaa Pamoja.`;
  return { title, description: desc, openGraph: { title, description: desc, images: r.photos[0] ? [r.photos[0].url] : undefined } };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await load(id);
  if (!r) notFound();
  const { l, photos, host, places, user } = r;
  const rooms = (l.rooms ?? []) as Room[];
  const shares = computeShares(l.total_rent, l.split, rooms);
  const rules = RULES.filter(([k]) => l.rules?.[k]);
  const utils = UTILITIES.map(([k, label]) => ({ label, u: l.utilities?.[k] as { included: boolean; amount: number } | undefined })).filter((x) => x.u);
  const habits = Object.entries(host?.habits ?? {}).filter(([, v]) => v).map(([k]) => k.replace(/_/g, " "));
  const mapPlaces = places.map((p) => ({ name: p.name, category: p.category, note: p.note, lat: p.lat as number, lng: p.lng as number }));

  const ld = {
    "@context": "https://schema.org", "@type": "Accommodation", name: l.title, description: l.description ?? undefined,
    address: { "@type": "PostalAddress", addressLocality: l.area, addressCountry: "KE" },
    image: photos.map((p) => p.url),
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <ViewCounter id={l.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Gallery photos={photos} title={l.title} />

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-8">
          <header>
            <p className="flex items-center gap-1 text-sm font-semibold text-muted"><MapPin size={14} aria-hidden />{l.area} · {HOUSE_LABEL[l.house as keyof typeof HOUSE_LABEL]}{l.furnished ? " · Furnished" : ""}</p>
            <h1 className="mt-1 text-3xl font-extrabold">{l.title}</h1>
            <p className="mt-1 text-lg"><b>{formatKES(shares.length ? Math.min(...shares) : l.total_rent / l.people_total)}</b> <span className="text-muted">per person, from {formatKES(l.total_rent)} total</span></p>
            <p className="text-sm text-muted">{l.spots_open} of {l.people_total} spots open{l.available_from ? ` · from ${new Date(l.available_from).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}` : ""}</p>
          </header>

          <div role="note" className="flex gap-3 rounded-card bg-accent-soft p-4"><ShieldAlert className="shrink-0 text-[#b45a22]" aria-hidden /><p className="font-semibold">Never pay before viewing the house and meeting the people.</p></div>

          {l.description && <section><h2 className="text-xl font-bold">About the home</h2><p className="mt-2 whitespace-pre-line">{l.description}</p></section>}

          <section aria-labelledby="split-h">
            <h2 id="split-h" className="text-xl font-bold">Rent split</h2>
            <div className="mt-3 grid items-center gap-5 sm:grid-cols-[160px_1fr]">
              <div className="mx-auto size-40"><Donut values={shares.length ? shares : [1]} label="Rent split" centre="100%" /></div>
              <ul className="space-y-1.5">
                {rooms.map((room, i) => (
                  <li key={i} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-sm shadow-soft">
                    <span className="flex items-center gap-2 font-semibold"><span aria-hidden className="size-3 rounded-full" style={{ background: SHARE_COLORS[i % SHARE_COLORS.length] }} />{room.name}{room.occupant ? "" : " · Available"}</span>
                    <span className="font-extrabold">{formatKES(shares[i] ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
            {l.deposit ? <p className="mt-3 text-sm text-muted">Deposit: {formatKES(l.deposit)}</p> : null}
            {utils.length > 0 && <p className="mt-1 text-sm text-muted">Utilities: {utils.map(({ label, u }) => `${label} ${u!.included ? "included" : u!.amount ? formatKES(u!.amount) : "extra"}`).join(" · ")}{l.utilities_split_separately ? " (split separately)" : ""}</p>}
          </section>

          <FloorPlan rooms={rooms} shares={shares} />

          {(rules.length > 0 || l.rules_text) && (
            <section><h2 className="text-xl font-bold">House rules</h2>
              <ul className="mt-2 flex flex-wrap gap-2">{rules.map(([k, label]) => <li key={k} className="rounded-full bg-primary-soft px-3 py-1.5 text-sm font-semibold text-primary-dark">{label}</li>)}</ul>
              {l.rules_text && <p className="mt-2 text-sm">{l.rules_text}</p>}
            </section>
          )}

          <section><h2 className="text-xl font-bold">Location</h2>
            <p className="mb-2 text-sm text-muted">{l.exact_visible ? "Exact location." : "Approximate area. The host shares the exact address in chat."}</p>
            <AreaMapLazy lat={l.lat} lng={l.lng} exact={l.exact_visible} places={mapPlaces} />
            {mapPlaces.length > 0 && <ul className="mt-3 flex flex-wrap gap-2 text-sm">{mapPlaces.map((p) => <li key={p.name} className="rounded-full border border-line bg-white px-3 py-1">{p.name}{p.note ? ` · ${p.note}` : ""}</li>)}</ul>}
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <section aria-labelledby="host-h" className="rounded-card border border-line bg-card p-5 shadow-soft">
            <h2 id="host-h" className="text-sm font-bold text-muted">Who you would live with</h2>
            <p className="mt-2 flex items-center gap-2 text-xl font-extrabold">{host?.first_name ?? "Host"}
              {host?.phone_verified && <BadgeCheck size={18} className="text-primary-dark" aria-label="Phone verified" />}
              {host?.id_verified && <BadgeCheck size={18} className="text-sky" aria-label="ID verified" />}</p>
            <p className="text-sm text-muted">{[host?.age_range, host?.occupation ?? host?.campus].filter(Boolean).join(" · ")}</p>
            {habits.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">{habits.map((h) => <li key={h} className="rounded-full bg-background px-2.5 py-1 text-xs font-semibold capitalize">{h}</li>)}</ul>}
            {host?.bio && <p className="mt-2 text-sm">{host.bio}</p>}
          </section>
          <ContactButtons id={l.id} isOwner={user?.id === l.owner_id} />
          <ShareButtons title={l.title} id={l.id} />
          <ReportButton id={l.id} />
          <p className="text-xs text-muted">Listed on {brand.name} by {brand.company.name}.</p>
        </aside>
      </div>
    </main>
  );
}
