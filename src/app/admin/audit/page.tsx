import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { Pager, pageOf, range } from "@/components/admin/Bits";

export const metadata: Metadata = { title: "Audit log" };

export default async function Audit({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireStaff();
  const page = pageOf((await searchParams).page);
  const [a, b] = range(page);
  const { data, count } = await createAdminClient().from("admin_audit_log").select("id, action, target, meta, created_at, who:profiles!admin_audit_log_admin_id_fkey(first_name, role)", { count: "exact" }).order("created_at", { ascending: false }).range(a, b);
  return (
    <main>
      <h1 className="text-3xl font-extrabold">Audit log</h1>
      <p className="mt-1 text-sm text-muted">Every action taken in the admin area.</p>
      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-background text-xs uppercase tracking-wide text-muted"><tr>{["When", "Who", "Action", "Target", "Details"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>{(data ?? []).length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted">Nothing yet.</td></tr>}
            {(data ?? []).map((e) => { const w = Array.isArray(e.who) ? e.who[0] : e.who; return (
              <tr key={e.id} className="border-b border-line last:border-0 align-top"><td className="p-3 whitespace-nowrap">{new Date(e.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td><td className="p-3">{w?.first_name ?? "–"} <span className="text-xs text-muted">{w?.role}</span></td><td className="p-3 font-semibold">{e.action}</td><td className="p-3">{e.target ?? "–"}</td><td className="max-w-xs truncate p-3 text-xs text-muted" title={e.meta ? JSON.stringify(e.meta) : ""}>{e.meta ? JSON.stringify(e.meta) : ""}</td></tr>); })}</tbody>
        </table>
      </div>
      <Pager page={page} total={count ?? 0} base="/admin/audit" params={{}} />
    </main>
  );
}
