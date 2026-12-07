import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge, Filters, Pager, pageOf, range, safe } from "@/components/admin/Bits";
import { formatKES } from "@/lib/utils";

export const metadata: Metadata = { title: "Payments" };

export default async function Payments({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireStaff("payments");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const q = safe(sp.q);
  let query = createAdminClient().from("payments").select("id, amount, status, mpesa_receipt, phone, created_at, paid_at, simulated, failure_reason, payer:profiles!payments_user_id_fkey(first_name), boosts(days)", { count: "exact" }).order("created_at", { ascending: false });
  if (sp.status && ["pending", "paid", "failed", "cancelled"].includes(sp.status)) query = query.eq("status", sp.status);
  if (q) query = query.or(`mpesa_receipt.ilike.%${q}%,phone.ilike.%${q}%`);
  const [a, b] = range(page);
  const { data, count } = await query.range(a, b);
  return (
    <main>
      <h1 className="text-3xl font-extrabold">Payments</h1>
      <div className="mt-4"><Filters q={sp.q} selects={[{ name: "status", label: "Status", value: sp.status, options: [["paid", "Paid"], ["pending", "Pending"], ["failed", "Failed"], ["cancelled", "Cancelled"]] }]} /></div>
      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-background text-xs uppercase tracking-wide text-muted"><tr>{["When", "Who", "Boost", "Amount", "Receipt", "Status"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>
            {(data ?? []).length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted">No payments yet.</td></tr>}
            {(data ?? []).map((p) => { const payer = Array.isArray(p.payer) ? p.payer[0] : p.payer; const bo = Array.isArray(p.boosts) ? p.boosts[0] : p.boosts; return (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="p-3">{new Date(p.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="p-3">{payer?.first_name ?? "–"}<span className="block text-xs text-muted">{p.phone}</span></td>
                <td className="p-3">{bo ? `${bo.days} days` : "–"}</td><td className="p-3 font-bold">{formatKES(p.amount)}</td>
                <td className="p-3">{p.mpesa_receipt ?? "–"}{p.simulated && <> <Badge tone="peach">simulated</Badge></>}</td>
                <td className="p-3"><Badge tone={p.status === "paid" ? "green" : p.status === "pending" ? "grey" : "red"}>{p.status}</Badge>{p.failure_reason && <span className="block text-xs text-muted">{p.failure_reason}</span>}</td>
              </tr>); })}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={count ?? 0} base="/admin/payments" params={{ q: sp.q, status: sp.status }} />
    </main>
  );
}
