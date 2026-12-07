import type { Metadata } from "next";
import { PERMISSIONS, requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/admin/Bits";
import { TeamForm, RemoveButton } from "./TeamForm";

export const metadata: Metadata = { title: "Team" };

export default async function Team() {
  const me = await requireStaff("team");
  const db = createAdminClient();
  const { data } = await db.from("profiles").select("id, role, first_name, permissions").in("role", ["admin", "moderator"]).order("role");
  const emails = new Map<string, string>();
  await Promise.all((data ?? []).map(async (p) => { const u = await db.auth.admin.getUserById(p.id); if (u.data.user?.email) emails.set(p.id, u.data.user.email); }));
  return (
    <main className="max-w-3xl">
      <h1 className="text-3xl font-extrabold">Admins and moderators</h1>
      <ul className="mt-4 space-y-2">{(data ?? []).map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-card p-4">
          <div><b>{p.first_name ?? "Unnamed"}</b> <Badge tone={p.role === "admin" ? "peach" : "grey"}>{p.role}</Badge><p className="text-xs text-muted">{emails.get(p.id)}</p>
            {p.role === "moderator" && <p className="mt-1 text-xs">Can manage: {p.permissions?.length ? p.permissions.map((x: string) => PERMISSIONS.find((q) => q[0] === x)?.[1] ?? x).join(", ") : "nothing yet"}</p>}</div>
          {me.role === "admin" && p.id !== me.id && <RemoveButton id={p.id} />}
        </li>))}</ul>
      {me.role === "admin" && <TeamForm />}
    </main>
  );
}
