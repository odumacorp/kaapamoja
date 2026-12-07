import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

import { PERMISSIONS } from "@/lib/admin-permissions";
export { PERMISSIONS };
export type Permission = (typeof PERMISSIONS)[number][0];

export type Staff = { id: string; role: "admin" | "moderator"; permissions: string[]; name: string | null };

/** Returns the signed-in staff member, or null. Admins can do everything; moderators only what they were given. */
export async function getStaff(): Promise<Staff | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from("profiles").select("id, role, permissions, first_name, suspended").eq("id", user.id).single();
  if (!p || p.suspended || (p.role !== "admin" && p.role !== "moderator")) return null;
  return { id: p.id, role: p.role, permissions: p.permissions ?? [], name: p.first_name };
}

export const can = (s: Staff, perm: Permission) => s.role === "admin" || s.permissions.includes(perm);

/** Use at the top of every admin page and action. Not signed in or not staff: sent away, never told why. */
export async function requireStaff(perm?: Permission): Promise<Staff> {
  const s = await getStaff();
  if (!s) redirect("/app/sign-in?next=/admin");
  if (perm && !can(s, perm)) redirect("/admin?denied=1");
  return s;
}

export async function audit(adminId: string, action: string, target?: string, meta?: Record<string, unknown>) {
  await createAdminClient().from("admin_audit_log").insert({ admin_id: adminId, action, target: target ?? null, meta: meta ?? null });
}
