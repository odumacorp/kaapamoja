import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Heart } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SearchScene } from "@/components/illustrations/Scenes";
import { appHref } from "@/config/brand";
import { formatKES } from "@/lib/utils";

export const metadata: Metadata = { title: "Saved" };

export default async function Saved() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/saved");
  const [{ data: favs }, { data: searches }] = await Promise.all([
    supabase.from("favourites").select("listing_id, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("saved_searches").select("id, name, filters, alerts").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);
  const ids = (favs ?? []).map((f) => f.listing_id);
  const { data: listings } = ids.length ? await supabase.from("listings_view").select("id, title, area, price_from, status").in("id", ids) : { data: [] };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Saved</h1>
      <h2 className="mt-6 flex items-center gap-2 text-xl font-bold"><Heart size={20} aria-hidden />Rooms</h2>
      {(listings ?? []).length === 0 ? (
        <div className="mt-4 text-center"><div className="mx-auto w-48"><SearchScene /></div><p className="mt-3 font-bold">Nothing saved yet</p><p className="text-sm text-muted">Tap the heart on a room to keep it here.</p><Link href={appHref("/map")} className="mt-3 inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Find a room</Link></div>
      ) : (
        <ul className="mt-3 space-y-2">{listings!.map((l) => <li key={l.id}><Link href={appHref(`/listing/${l.id}`)} className="flex min-h-14 items-center justify-between rounded-2xl border border-line bg-card p-4 shadow-soft hover:bg-primary-soft"><span><b>{l.title}</b><span className="block text-sm text-muted">{l.area}{l.status !== "published" ? ` · ${l.status}` : ""}</span></span><b>{formatKES(l.price_from)}</b></Link></li>)}</ul>
      )}
      <h2 className="mt-10 flex items-center gap-2 text-xl font-bold"><Bell size={20} aria-hidden />Saved searches</h2>
      {(searches ?? []).length === 0 ? <p className="mt-2 text-sm text-muted">Save a search on the map and we will tell you when a new room matches.</p> : (
        <ul className="mt-3 space-y-2">{searches!.map((s) => <li key={s.id} className="flex min-h-14 items-center justify-between rounded-2xl border border-line bg-card p-4"><span className="font-semibold">{s.name}</span><span className="text-sm text-muted">{s.alerts ? "Alerts on" : "Alerts off"}</span></li>)}</ul>
      )}
    </main>
  );
}
