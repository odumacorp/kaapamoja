import type { Metadata } from "next";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { requireStaff } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { formatKES } from "@/lib/utils";
import { Charts, type Metrics } from "./Charts";
import { HeatMap } from "./HeatMap";

export const metadata: Metadata = { title: "Dashboard" };

const day = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5);

function Kpi({ label, value, change }: { label: string; value: string; change?: number | null }) {
  return (
    <div className="rounded-card border border-line bg-card p-4 shadow-soft">
      <p className="text-xs font-bold text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold">{value}</p>
      {change != null && <p className={`mt-1 flex items-center gap-0.5 text-xs font-bold ${change >= 0 ? "text-primary-dark" : "text-red-700"}`}>{change >= 0 ? <ArrowUpRight size={14} aria-hidden /> : <ArrowDownRight size={14} aria-hidden />}{Math.abs(change).toFixed(0)}% vs previous period</p>}
    </div>
  );
}
const pct = (cur: number, prev: number) => (prev === 0 ? (cur === 0 ? 0 : null) : ((cur - prev) / prev) * 100);

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; denied?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const to = sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : day(new Date());
  const from = sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : day(daysAgo(29));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_metrics", { p_from: `${from}T00:00:00+03:00`, p_to: `${to}T23:59:59+03:00` });
  const m = data as Metrics | null;

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Dashboard</h1>
        <form className="flex flex-wrap items-end gap-2" aria-label="Date range">
          <div><label htmlFor="from" className="block text-xs font-bold text-muted">From</label><input id="from" name="from" type="date" defaultValue={from} max={to} className="min-h-11 rounded-xl border border-line bg-white px-3" /></div>
          <div><label htmlFor="to" className="block text-xs font-bold text-muted">To</label><input id="to" name="to" type="date" defaultValue={to} className="min-h-11 rounded-xl border border-line bg-white px-3" /></div>
          <button className="min-h-11 rounded-full bg-primary-dark px-5 text-sm font-bold text-white">Apply</button>
        </form>
      </div>
      {sp.denied && <p role="alert" className="mt-3 rounded-2xl bg-accent-soft p-3 text-sm">You do not have access to that area.</p>}
      {error || !m ? <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-red-700">Could not load the numbers. Check the database connection.</p> : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            <Kpi label="Total users" value={m.kpis.total_users.toLocaleString("en-KE")} />
            <Kpi label="New users today" value={String(m.kpis.new_today)} />
            <Kpi label="New users this week" value={String(m.kpis.new_week)} />
            <Kpi label="New users in period" value={String(m.kpis.new_users[0])} change={pct(m.kpis.new_users[0], m.kpis.new_users[1])} />
            <Kpi label="Landing page visits" value={String(m.kpis.visits[0])} change={pct(m.kpis.visits[0], m.kpis.visits[1])} />
            <Kpi label="Landing to sign-up" value={m.kpis.visits[0] ? `${((m.kpis.new_users[0] / m.kpis.visits[0]) * 100).toFixed(1)}%` : "–"} change={m.kpis.visits[0] && m.kpis.visits[1] ? pct(m.kpis.new_users[0] / m.kpis.visits[0], m.kpis.new_users[1] / m.kpis.visits[1]) : null} />
            <Kpi label="Active listings" value={String(m.kpis.active_listings)} />
            <Kpi label="Filled listings" value={String(m.kpis.filled_listings)} />
            <Kpi label="Landlords" value={String(m.kpis.landlords)} />
            <Kpi label="Verified users" value={String(m.kpis.verified_users)} />
            <Kpi label="Messages sent" value={m.kpis.messages[0].toLocaleString("en-KE")} change={pct(m.kpis.messages[0], m.kpis.messages[1])} />
            <Kpi label="Boost revenue" value={formatKES(Number(m.kpis.revenue[0]))} change={pct(Number(m.kpis.revenue[0]), Number(m.kpis.revenue[1]))} />
          </div>
          <p className="mt-2 text-xs text-muted">Sign-up conversion is new accounts divided by landing page visits in the period. It is a guide, not a tracked funnel.</p>
          <Charts m={m} />
          <section className="mt-8"><h2 className="text-xl font-bold">Where listings and seekers are</h2><HeatMap /></section>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            {(["users", "listings", "payments", "events"] as const).map((t) => <a key={t} href={`/api/admin/export?type=${t}&from=${from}&to=${to}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 font-semibold hover:bg-primary-soft">Export {t} (CSV)</a>)}
          </div>
        </>
      )}
    </main>
  );
}
