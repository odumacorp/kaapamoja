import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge, Filters, Pager, pageOf, range } from "@/components/admin/Bits";
import { ReportActions } from "./ReportActions";

export const metadata: Metadata = { title: "Reports" };

export default async function Reports({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireStaff("reports");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const status = sp.status ?? "open";
  const db = createAdminClient();
  let q = db.from("reports").select("id, target_type, target_id, reason, details, status, auto_flagged, created_at, reporter:profiles!reports_reporter_id_fkey(first_name)", { count: "exact" }).order("created_at", { ascending: false });
  if (status !== "all") q = q.eq("status", status);
  const [a, b] = range(page);
  const { data, count } = await q.range(a, b);

  // Evidence for each report: what was reported, in context.
  const items = await Promise.all((data ?? []).map(async (r) => {
    let evidence = "";
    let link: string | null = null;
    if (r.target_type === "listing") { const l = (await db.from("listings").select("title, area, status").eq("id", r.target_id).maybeSingle()).data; evidence = l ? `${l.title} · ${l.area} · ${l.status}` : "Listing no longer exists"; link = `/app/listing/${r.target_id}`; }
    else if (r.target_type === "profile") { const p = (await db.from("profiles").select("first_name, role, suspended").eq("id", r.target_id).maybeSingle()).data; evidence = p ? `${p.first_name ?? "Unnamed"} (${p.role})${p.suspended ? " · already suspended" : ""}` : "Profile no longer exists"; }
    else { const m = (await db.from("messages").select("body, kind, created_at").eq("id", r.target_id).maybeSingle()).data; evidence = m ? `“${m.body ?? m.kind}”` : "Message no longer exists"; }
    const reporter = Array.isArray(r.reporter) ? r.reporter[0] : r.reporter;
    return { ...r, evidence, link, reporterName: reporter?.first_name ?? null };
  }));

  return (
    <main>
      <h1 className="text-3xl font-extrabold">Reports</h1>
      <div className="mt-4"><Filters selects={[{ name: "status", label: "Status", value: status, options: [["open", "Open"], ["resolved", "Resolved"], ["dismissed", "Dismissed"], ["banned", "Banned"], ["all", "All"]] }]} /></div>
      <ul className="mt-4 space-y-3">
        {items.length === 0 && <li className="rounded-card border border-dashed border-line p-8 text-center text-muted">No reports here.</li>}
        {items.map((r) => (
          <li key={r.id} className="rounded-card border border-line bg-card p-4 shadow-soft">
            <div className="flex flex-wrap items-center gap-2"><Badge tone={r.status === "open" ? "red" : "green"}>{r.status}</Badge><Badge>{r.target_type}</Badge>{r.auto_flagged && <Badge tone="peach">automatic</Badge>}<span className="text-xs text-muted">{new Date(r.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{r.reporterName ? ` · from ${r.reporterName}` : ""}</span></div>
            <p className="mt-2 font-bold">{r.reason}</p>
            {r.details && <p className="text-sm text-muted">{r.details}</p>}
            <p className="mt-2 rounded-xl bg-background p-3 text-sm"><b>Evidence:</b> {r.evidence}{r.link && <> · <Link href={r.link} target="_blank" className="font-semibold text-primary-dark underline">Open</Link></>}</p>
            {r.status === "open" && <ReportActions id={r.id} isListing={r.target_type === "listing"} />}
          </li>
        ))}
      </ul>
      <Pager page={page} total={count ?? 0} base="/admin/reports" params={{ status }} />
    </main>
  );
}
