import { NextResponse } from "next/server";
import { audit, can, getStaff, type Permission } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const csv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return "no data\n";
  const cols = Object.keys(rows[0]);
  // Prefix cells that start with =, +, - or @ so spreadsheets never run them as formulas.
  const esc = (v: unknown) => { let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); if (/^[=+\-@]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n") + "\n";
};

export async function GET(req: Request) {
  const staff = await getStaff();
  if (!staff) return new NextResponse("Not found", { status: 404 });
  const u = new URL(req.url);
  const type = u.searchParams.get("type") ?? "";
  const from = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get("from") ?? "") ? u.searchParams.get("from")! : "2000-01-01";
  const to = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get("to") ?? "") ? u.searchParams.get("to")! : "2999-01-01";
  const need: Record<string, Permission | undefined> = { users: "users", listings: "listings", payments: "payments", events: undefined };
  if (!(type in need) || (need[type] && !can(staff, need[type]!))) return new NextResponse("Not found", { status: 404 });

  const db = createAdminClient();
  let rows: Record<string, unknown>[] = [];
  if (type === "users") rows = (await db.from("profiles").select("id, role, first_name, home_area, phone_verified, id_verified, landlord_verified, suspended, created_at").gte("created_at", from).lte("created_at", `${to}T23:59:59Z`).limit(10000)).data ?? [];
  if (type === "listings") rows = (await db.from("listings").select("id, title, area, status, house, total_rent, price_from, people_total, spots_open, gender_pref, featured, views, created_at").gte("created_at", from).lte("created_at", `${to}T23:59:59Z`).limit(10000)).data ?? [];
  if (type === "payments") rows = (await db.from("payments").select("id, amount, status, mpesa_receipt, created_at, paid_at").gte("created_at", from).lte("created_at", `${to}T23:59:59Z`).limit(10000)).data ?? [];
  if (type === "events") rows = (await db.from("page_events").select("created_at, event, path, target").gte("created_at", from).lte("created_at", `${to}T23:59:59Z`).limit(20000)).data ?? [];
  await audit(staff.id, "export.csv", type, { from, to, rows: rows.length });
  return new NextResponse(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="kaapamoja-${type}-${from}-to-${to}.csv"` } });
}
