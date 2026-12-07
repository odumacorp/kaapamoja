import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { BulkTable } from "@/components/admin/BulkTable";
import { Badge, Filters, Pager, pageOf, range, safe } from "@/components/admin/Bits";
import { formatKES } from "@/lib/utils";
import { listingBulk } from "../actions";

export const metadata: Metadata = { title: "Listings" };
const STATUSES = ["draft", "pending", "published", "paused", "filled", "expired", "hidden"];

export default async function Listings({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; featured?: string; page?: string }> }) {
  await requireStaff("listings");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const q = safe(sp.q);
  let query = createAdminClient().from("listings").select("id, title, area, status, price_from, total_rent, featured, boosted_until, is_seed, type, created_at", { count: "exact" }).order("status", { ascending: true }).order("created_at", { ascending: false });
  if (sp.status && STATUSES.includes(sp.status)) query = query.eq("status", sp.status);
  if (sp.featured === "1") query = query.eq("featured", true);
  if (q) query = query.or(`title.ilike.%${q}%,area.ilike.%${q}%`);
  const [a, b] = range(page);
  const { data, count } = await query.range(a, b);
  const tone = (s: string) => (s === "published" ? "green" : s === "pending" || s === "hidden" ? "red" : "grey") as "green" | "red" | "grey";

  const rows = (data ?? []).map((l) => ({
    id: l.id,
    cells: [
      <span key="t"><Link href={`/app/listing/${l.id}`} className="font-bold hover:underline" target="_blank">{l.title}</Link>{l.is_seed && <> <Badge tone="peach">demo</Badge></>}<span className="block text-xs text-muted">{l.type === "landlord_unit" ? "Landlord unit" : "Shared room"}</span></span>,
      l.area ?? "–", <Badge key="s" tone={tone(l.status)}>{l.status}</Badge>, formatKES(l.price_from ?? l.total_rent),
      <span key="f" className="flex flex-wrap gap-1">{l.featured && <Badge tone="peach">featured</Badge>}{l.boosted_until && new Date(l.boosted_until) > new Date() && <Badge tone="green">boosted</Badge>}</span>,
      new Date(l.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short" }),
    ],
  }));

  return (
    <main>
      <h1 className="text-3xl font-extrabold">Listings</h1>
      <div className="mt-4"><Filters q={sp.q} selects={[{ name: "status", label: "Status", value: sp.status, options: STATUSES.map((s) => [s, s]) }, { name: "featured", label: "Featured", value: sp.featured, options: [["1", "Featured only"]] }]} /></div>
      <BulkTable columns={["Listing", "Area", "Status", "Per person", "Flags", "Posted"]} rows={rows} run={listingBulk as (ids: string[], a: string) => ReturnType<typeof listingBulk>} actions={[
        { label: "Approve", value: "approve" }, { label: "Hide", value: "hide" }, { label: "Feature on landing page", value: "feature" }, { label: "Remove feature", value: "unfeature" },
        { label: "Delete", value: "delete", danger: true, confirm: "Delete the selected listings for good? This cannot be undone." },
      ]} />
      <Pager page={page} total={count ?? 0} base="/admin/listings" params={{ q: sp.q, status: sp.status, featured: sp.featured }} />
    </main>
  );
}
