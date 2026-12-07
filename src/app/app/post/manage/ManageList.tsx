"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PinScene } from "@/components/illustrations/Scenes";
import { appHref } from "@/config/brand";
import { cn, formatKES } from "@/lib/utils";

type Item = { id: string; title: string; area: string | null; status: string; total_rent: number; people_total: number; expires_at: string | null; views: number };
const inThirtyDays = () => new Date(Date.now() + 30 * 864e5).toISOString();
const LABEL: Record<string, string> = { draft: "Draft", pending: "Under review", published: "Live", paused: "Paused", filled: "Filled", expired: "Expired", hidden: "Hidden" };

export function ManageList({ items, held }: { items: Item[]; held: boolean }) {
  const [list, setList] = useState(items);
  const [err, setErr] = useState("");

  async function setStatus(id: string, status: string) {
    setErr("");
    const { error } = await createClient().from("listings").update({ status, ...(status === "published" ? { expires_at: inThirtyDays() } : {}) }).eq("id", id);
    if (error) return setErr("That did not work. Please try again.");
    setList((l) => l.map((x) => (x.id === id ? { ...x, status } : x)));
  }

  const btn = "min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-primary-soft";
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-extrabold">My listings</h1><Link href={appHref("/post")} className="inline-flex min-h-11 items-center rounded-full bg-primary-dark px-5 text-sm font-bold text-white">New listing</Link></div>
      {held && <p role="status" className="mt-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm">Your listing is being reviewed before it goes live. This usually takes a short while.</p>}
      {err && <p role="alert" className="mt-4 text-sm text-red-700">{err}</p>}
      {list.length === 0 ? (
        <div className="mt-10 text-center"><div className="mx-auto w-56"><PinScene /></div><p className="mt-4 font-bold">No listings yet</p><p className="text-muted">Post your first room and meet people who fit your home.</p></div>
      ) : (
        <ul className="mt-6 space-y-3">
          {list.map((l) => (
            <li key={l.id} className="rounded-card border border-line bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><Link href={appHref(`/listing/${l.id}`)} className="text-lg font-bold hover:underline">{l.title}</Link><p className="text-sm text-muted">{l.area} · {formatKES(l.total_rent)} total · {l.views} views</p></div>
                <span className={cn("rounded-full px-3 py-1 text-xs font-extrabold", l.status === "published" ? "bg-primary-soft text-primary-dark" : "bg-line")}>{LABEL[l.status] ?? l.status}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`${appHref("/post")}?edit=${l.id}`} className={cn(btn, "inline-flex items-center")}>Edit</Link>
                {l.status === "draft" && <button className={btn} onClick={() => setStatus(l.id, "published")}>Publish</button>}
                {l.status === "published" && <button className={btn} onClick={() => setStatus(l.id, "paused")}>Pause</button>}
                {(l.status === "paused" || l.status === "expired" || l.status === "filled") && <button className={btn} onClick={() => setStatus(l.id, "published")}>{l.status === "paused" ? "Resume" : "Renew"}</button>}
                {l.status === "published" && <button className={btn} onClick={() => setStatus(l.id, "filled")}>Mark as filled</button>}
                {l.status === "published" && <Link href={appHref(`/landlord/boost/${l.id}`)} className={cn(btn, "inline-flex items-center")}>Boost</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
