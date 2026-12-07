import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { appHref } from "@/config/brand";
import { cn, formatKES } from "@/lib/utils";

export const metadata: Metadata = { title: "Payment history" };

export default async function Payments() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/landlord/payments");
  const { data } = await supabase.from("payments").select("id, amount, status, mpesa_receipt, created_at, boosts(days, listings(title))").eq("user_id", user.id).order("created_at", { ascending: false });
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Payment history</h1>
      {(data ?? []).length === 0 ? <p className="mt-4 text-muted">No payments yet.</p> : (
        <ul className="mt-5 space-y-2">{data!.map((p) => {
          const b = Array.isArray(p.boosts) ? p.boosts[0] : p.boosts;
          const l = b && (Array.isArray(b.listings) ? b.listings[0] : b.listings);
          return <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-card p-4 shadow-soft">
            <div><p className="font-bold">{b ? `${b.days}-day boost` : "Payment"}{l ? ` · ${l.title}` : ""}</p><p className="text-sm text-muted">{new Date(p.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}{p.mpesa_receipt ? ` · Receipt ${p.mpesa_receipt}` : ""}</p></div>
            <div className="text-right"><p className="font-extrabold">{formatKES(p.amount)}</p><span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold", p.status === "paid" ? "bg-primary-soft text-primary-dark" : p.status === "pending" ? "bg-line" : "bg-red-50 text-red-700")}>{p.status}</span></div></li>;
        })}</ul>
      )}
      <Link href={appHref("/landlord")} className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-primary-dark underline">Back to dashboard</Link>
    </main>
  );
}
