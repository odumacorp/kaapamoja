import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { BulkTable } from "@/components/admin/BulkTable";
import { Badge, Filters, Pager, pageOf, range, safe } from "@/components/admin/Bits";
import { userBulk } from "../actions";

export const metadata: Metadata = { title: "Users" };

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }> }) {
  await requireStaff("users");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const db = createAdminClient();
  const q = safe(sp.q);

  let query = db.from("profiles").select("id, role, first_name, phone, home_area, phone_verified, id_verified, landlord_verified, suspended, is_seed, created_at", { count: "exact" }).order("created_at", { ascending: false });
  if (sp.role && ["seeker", "host", "landlord", "admin", "moderator"].includes(sp.role)) query = query.eq("role", sp.role);
  if (sp.status === "suspended") query = query.eq("suspended", true);
  if (sp.status === "verified") query = query.or("phone_verified.eq.true,id_verified.eq.true,landlord_verified.eq.true");
  if (q) {
    if (q.includes("@")) {
      const all = await db.auth.admin.listUsers({ perPage: 1000 });
      const ids = all.data.users.filter((u) => u.email?.toLowerCase().includes(q.toLowerCase())).map((u) => u.id);
      query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    } else query = query.or(`first_name.ilike.%${q}%,phone.ilike.%${q}%,home_area.ilike.%${q}%`);
  }
  const [a, b] = range(page);
  const { data, count } = await query.range(a, b);
  const emails = new Map<string, string>();
  await Promise.all((data ?? []).map(async (u) => { const r = await db.auth.admin.getUserById(u.id); if (r.data.user?.email) emails.set(u.id, r.data.user.email); }));

  const rows = (data ?? []).map((u) => ({
    id: u.id,
    cells: [
      <span key="n"><b>{u.first_name ?? "–"}</b>{u.is_seed && <> <Badge tone="peach">demo</Badge></>}<span className="block text-xs text-muted">{emails.get(u.id) ?? u.phone ?? "no contact"}</span></span>,
      <Badge key="r" tone={u.role === "admin" || u.role === "moderator" ? "peach" : "grey"}>{u.role}</Badge>,
      u.home_area ?? "–",
      <span key="v" className="flex flex-wrap gap-1">{u.phone_verified && <Badge tone="green">phone</Badge>}{u.id_verified && <Badge tone="green">ID</Badge>}{u.landlord_verified && <Badge tone="green">landlord</Badge>}{!u.phone_verified && !u.id_verified && !u.landlord_verified && "–"}</span>,
      u.suspended ? <Badge key="s" tone="red">suspended</Badge> : <Badge key="s" tone="green">active</Badge>,
      new Date(u.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }),
    ],
  }));

  return (
    <main>
      <h1 className="text-3xl font-extrabold">Users</h1>
      <div className="mt-4"><Filters q={sp.q} selects={[{ name: "role", label: "Role", value: sp.role, options: [["seeker", "Seeker"], ["host", "Host"], ["landlord", "Landlord"], ["moderator", "Moderator"], ["admin", "Admin"]] }, { name: "status", label: "Status", value: sp.status, options: [["suspended", "Suspended"], ["verified", "Verified"]] }]} /></div>
      <BulkTable columns={["User", "Role", "Area", "Verified", "Status", "Joined"]} rows={rows} run={userBulk as (ids: string[], a: string) => ReturnType<typeof userBulk>} actions={[
        { label: "Suspend", value: "suspend", danger: true, confirm: "Suspend the selected users? They will not be able to use the app." }, { label: "Reinstate", value: "unsuspend" },
        { label: "Mark phone verified", value: "verify_phone" }, { label: "Mark ID verified", value: "verify_id" }, { label: "Remove verification", value: "unverify" }, { label: "Send password reset", value: "reset_password" },
      ]} />
      <Pager page={page} total={count ?? 0} base="/admin/users" params={{ q: sp.q, role: sp.role, status: sp.status }} />
    </main>
  );
}
