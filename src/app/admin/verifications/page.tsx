import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge, Filters, Pager, pageOf, range } from "@/components/admin/Bits";
import { ReviewRow } from "./ReviewRow";

export const metadata: Metadata = { title: "Verification requests" };

export default async function Verifications({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireStaff("verifications");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const status = sp.status ?? "pending";
  let q = createAdminClient().from("verifications").select("id, kind, status, reason, created_at, user:profiles!verifications_user_id_fkey(first_name, role)", { count: "exact" }).order("created_at", { ascending: true });
  if (status !== "all") q = q.eq("status", status);
  const [a, b] = range(page);
  const { data, count } = await q.range(a, b);
  return (
    <main>
      <h1 className="text-3xl font-extrabold">Verification requests</h1>
      <div className="mt-4"><Filters selects={[{ name: "status", label: "Status", value: status, options: [["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]] }]} /></div>
      <p className="mt-3 text-sm text-muted">Documents are shown through a link that expires after two minutes, and are deleted once you approve or reject.</p>
      <ul className="mt-4 space-y-3">
        {(data ?? []).length === 0 && <li className="rounded-card border border-dashed border-line p-8 text-center text-muted">Nothing waiting.</li>}
        {(data ?? []).map((v) => {
          const u = Array.isArray(v.user) ? v.user[0] : v.user;
          return (
            <li key={v.id} className="rounded-card border border-line bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-center gap-2"><b>{u?.first_name ?? "Unnamed"}</b><Badge>{u?.role}</Badge><Badge tone="peach">{v.kind === "id" ? "ID document" : "Business document"}</Badge><Badge tone={v.status === "approved" ? "green" : v.status === "rejected" ? "red" : "grey"}>{v.status}</Badge><span className="text-xs text-muted">{new Date(v.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}</span></div>
              {v.reason && <p className="mt-1 text-sm text-muted">Reason: {v.reason}</p>}
              {v.status === "pending" && <ReviewRow id={v.id} />}
            </li>
          );
        })}
      </ul>
      <Pager page={page} total={count ?? 0} base="/admin/verifications" params={{ status }} />
    </main>
  );
}
