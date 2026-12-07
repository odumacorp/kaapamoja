"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, requireStaff, PERMISSIONS } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";
import { createClient as createAnon } from "@supabase/supabase-js";

export type Result = { ok: boolean; message: string };
const ids = z.array(z.string().uuid()).min(1).max(200);
const done = (path: string, message: string): Result => { revalidatePath(path); return { ok: true, message }; };
const fail = (message: string): Result => ({ ok: false, message });

export async function userBulk(rawIds: string[], action: "suspend" | "unsuspend" | "verify_phone" | "verify_id" | "unverify" | "reset_password"): Promise<Result> {
  const s = await requireStaff("users");
  const parsed = ids.safeParse(rawIds);
  if (!parsed.success) return fail("Select at least one user.");
  const db = createAdminClient();
  const list = parsed.data.filter((id) => id !== s.id); // nobody changes their own account here
  if (!list.length) return fail("You cannot change your own account here.");
  // Moderators never touch admin or moderator accounts.
  const { data: targets } = await db.from("profiles").select("id, role").in("id", list);
  const allowed = (targets ?? []).filter((t) => s.role === "admin" || (t.role !== "admin" && t.role !== "moderator")).map((t) => t.id);
  if (!allowed.length) return fail("None of those accounts can be changed by you.");

  if (action === "suspend" || action === "unsuspend") await db.from("profiles").update({ suspended: action === "suspend" }).in("id", allowed);
  else if (action === "verify_phone") await db.from("profiles").update({ phone_verified: true }).in("id", allowed);
  else if (action === "verify_id") await db.from("profiles").update({ id_verified: true }).in("id", allowed);
  else if (action === "unverify") await db.from("profiles").update({ phone_verified: false, id_verified: false, landlord_verified: false }).in("id", allowed);
  else {
    const anon = createAnon(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
    let sent = 0;
    for (const id of allowed) {
      const { data } = await db.auth.admin.getUserById(id);
      if (data.user?.email && !(await anon.auth.resetPasswordForEmail(data.user.email)).error) sent++;
    }
    await audit(s.id, "user.reset_password", `${allowed.length} users`, { ids: allowed, sent });
    return { ok: true, message: `Reset email sent to ${sent} user${sent === 1 ? "" : "s"} with an email address.` };
  }
  await audit(s.id, `user.${action}`, `${allowed.length} users`, { ids: allowed });
  return done("/admin/users", `Done for ${allowed.length} user${allowed.length === 1 ? "" : "s"}.`);
}

export async function listingBulk(rawIds: string[], action: "approve" | "hide" | "unhide" | "feature" | "unfeature" | "delete"): Promise<Result> {
  const s = await requireStaff("listings");
  const parsed = ids.safeParse(rawIds);
  if (!parsed.success) return fail("Select at least one listing.");
  const db = createAdminClient();
  const q = db.from("listings");
  if (action === "approve" || action === "unhide") await q.update({ status: "published" }).in("id", parsed.data);
  else if (action === "hide") await q.update({ status: "hidden" }).in("id", parsed.data);
  else if (action === "feature") await q.update({ featured: true }).in("id", parsed.data);
  else if (action === "unfeature") await q.update({ featured: false }).in("id", parsed.data);
  else await q.delete().in("id", parsed.data);
  await audit(s.id, `listing.${action}`, `${parsed.data.length} listings`, { ids: parsed.data });
  return done("/admin/listings", `Done for ${parsed.data.length} listing${parsed.data.length === 1 ? "" : "s"}.`);
}

export async function reportResolve(id: string, outcome: "resolved" | "dismissed" | "banned", hideTarget = false): Promise<Result> {
  const s = await requireStaff("reports");
  if (!z.string().uuid().safeParse(id).success) return fail("Bad request.");
  const db = createAdminClient();
  const { data: r } = await db.from("reports").select("id, target_type, target_id").eq("id", id).single();
  if (!r) return fail("Report not found.");
  if (outcome === "banned") {
    let userId: string | null = null;
    if (r.target_type === "profile") userId = r.target_id;
    else if (r.target_type === "listing") userId = (await db.from("listings").select("owner_id").eq("id", r.target_id).single()).data?.owner_id ?? null;
    else userId = (await db.from("messages").select("sender_id").eq("id", r.target_id).single()).data?.sender_id ?? null;
    if (userId) {
      const role = (await db.from("profiles").select("role").eq("id", userId).single()).data?.role;
      if (role === "admin" || role === "moderator") return fail("Staff accounts cannot be banned from here.");
      await db.from("profiles").update({ suspended: true }).eq("id", userId);
      await db.from("listings").update({ status: "hidden" }).eq("owner_id", userId).eq("status", "published");
    }
  }
  if (hideTarget && r.target_type === "listing") await db.from("listings").update({ status: "hidden" }).eq("id", r.target_id);
  await db.from("reports").update({ status: outcome }).eq("id", id);
  await audit(s.id, `report.${outcome}`, id, { target: r.target_type, hideTarget });
  return done("/admin/reports", outcome === "banned" ? "User banned and their listings hidden." : "Report closed.");
}

export async function verificationReview(id: string, approve: boolean, reason: string): Promise<Result> {
  const s = await requireStaff("verifications");
  if (!z.string().uuid().safeParse(id).success) return fail("Bad request.");
  if (!approve && reason.trim().length < 3) return fail("Give a short reason so they know what to fix.");
  const db = createAdminClient();
  const { data: v } = await db.from("verifications").select("id, user_id, kind, document_path").eq("id", id).single();
  if (!v) return fail("Request not found.");
  await db.from("verifications").update({ status: approve ? "approved" : "rejected", reason: approve ? null : reason.trim().slice(0, 300), reviewed_by: s.id }).eq("id", id);
  if (approve) await db.from("profiles").update(v.kind === "business" ? { landlord_verified: true, id_verified: true } : { id_verified: true }).eq("id", v.user_id);
  // Documents are only kept while they are needed for the decision.
  await db.storage.from("verification-docs").remove([v.document_path]);
  await audit(s.id, approve ? "verification.approve" : "verification.reject", id, { user: v.user_id, reason: approve ? null : reason });
  return done("/admin/verifications", approve ? "Approved. The badge is live." : "Rejected. They can submit again.");
}

const settingKeys = ["stats_threshold", "show_store_badges", "boost_prices", "max_photos", "listing_expiry_days", "moderation", "brand_overrides"] as const;
const contentKeys = ["hero", "safety_tips", "featured_areas"] as const;

export async function saveSetting(key: (typeof settingKeys)[number], value: unknown): Promise<Result> {
  const s = await requireStaff(key === "stats_threshold" || key === "show_store_badges" ? "content" : "settings");
  if (!settingKeys.includes(key)) return fail("Unknown setting.");
  const schemas: Record<string, z.ZodTypeAny> = {
    stats_threshold: z.object({ rooms: z.number().int().min(0), areas: z.number().int().min(0) }),
    show_store_badges: z.boolean(),
    boost_prices: z.object({ "3": z.number().int().min(10), "7": z.number().int().min(10), "30": z.number().int().min(10) }),
    max_photos: z.number().int().min(1).max(30),
    listing_expiry_days: z.number().int().min(1).max(365),
    moderation: z.object({ keywords: z.array(z.string().max(60)).max(200), profanity: z.array(z.string().max(60)).max(500), duplicate_photos: z.boolean() }),
    brand_overrides: z.object({ name: z.string().max(40).optional(), support_email: z.string().email().optional().or(z.literal("")), company_url: z.string().url().optional().or(z.literal("")), logo_url: z.string().url().optional().or(z.literal("")) }),
  };
  const parsed = schemas[key].safeParse(value);
  if (!parsed.success) return fail("Check the values and try again.");
  await createAdminClient().from("app_settings").upsert({ key, value: parsed.data });
  await audit(s.id, "setting.update", key, { value: parsed.data });
  return done("/admin/settings", "Saved.");
}

export async function saveContent(key: (typeof contentKeys)[number], value: unknown): Promise<Result> {
  const s = await requireStaff("content");
  if (!contentKeys.includes(key)) return fail("Unknown content.");
  await createAdminClient().from("landing_content").upsert({ key, value, updated_at: new Date().toISOString() });
  await audit(s.id, "content.update", key);
  revalidatePath("/");
  return done("/admin/content", "Saved. The landing page refreshes within a few minutes.");
}

export async function faqSave(item: { id?: string; question: string; answer: string; position: number; published: boolean }): Promise<Result> {
  const s = await requireStaff("content");
  const parsed = z.object({ id: z.string().uuid().optional(), question: z.string().min(3).max(200), answer: z.string().min(3).max(1000), position: z.number().int(), published: z.boolean() }).safeParse(item);
  if (!parsed.success) return fail("Add a question and an answer.");
  const { error } = await createAdminClient().from("faqs").upsert(parsed.data);
  if (error) return fail("Could not save.");
  await audit(s.id, "faq.save", parsed.data.question);
  revalidatePath("/");
  return done("/admin/content", "FAQ saved.");
}
export async function faqDelete(id: string): Promise<Result> {
  const s = await requireStaff("content");
  await createAdminClient().from("faqs").delete().eq("id", id);
  await audit(s.id, "faq.delete", id);
  revalidatePath("/");
  return done("/admin/content", "Removed.");
}

export async function testimonialSave(item: { id?: string; name: string; role: string; quote: string; published: boolean }): Promise<Result> {
  const s = await requireStaff("content");
  const parsed = z.object({ id: z.string().uuid().optional(), name: z.string().min(2).max(60), role: z.string().max(80), quote: z.string().min(10).max(400), published: z.boolean() }).safeParse(item);
  if (!parsed.success) return fail("Add a name and a real quote of at least 10 characters.");
  const { error } = await createAdminClient().from("testimonials").upsert(parsed.data);
  if (error) return fail("Could not save.");
  await audit(s.id, "testimonial.save", parsed.data.name);
  revalidatePath("/");
  return done("/admin/content", "Saved.");
}
export async function testimonialDelete(id: string): Promise<Result> {
  const s = await requireStaff("content");
  await createAdminClient().from("testimonials").delete().eq("id", id);
  await audit(s.id, "testimonial.delete", id);
  revalidatePath("/");
  return done("/admin/content", "Removed.");
}

export async function addStaff(email: string, role: "admin" | "moderator", permissions: string[]): Promise<Result> {
  const s = await requireStaff("team");
  if (s.role !== "admin") return fail("Only admins can add staff.");
  const parsed = z.object({ email: z.string().email(), role: z.enum(["admin", "moderator"]), permissions: z.array(z.enum(PERMISSIONS.map((p) => p[0]) as [string, ...string[]])) }).safeParse({ email, role, permissions });
  if (!parsed.success) return fail("Enter a valid email address.");
  const db = createAdminClient();
  const list = await db.auth.admin.listUsers({ perPage: 1000 });
  const user = list.data.users.find((u) => u.email?.toLowerCase() === parsed.data.email.toLowerCase());
  if (!user) return fail("No account with that email. Ask them to sign up first.");
  await db.from("profiles").update({ role: parsed.data.role, permissions: parsed.data.role === "admin" ? [] : parsed.data.permissions, onboarded: true }).eq("id", user.id);
  await audit(s.id, "staff.add", parsed.data.email, { role: parsed.data.role, permissions: parsed.data.permissions });
  return done("/admin/team", `${parsed.data.email} is now ${parsed.data.role === "admin" ? "an admin" : "a moderator"}.`);
}
export async function removeStaff(id: string): Promise<Result> {
  const s = await requireStaff("team");
  if (s.role !== "admin") return fail("Only admins can remove staff.");
  if (id === s.id) return fail("You cannot remove yourself.");
  await createAdminClient().from("profiles").update({ role: "seeker", permissions: [] }).eq("id", id);
  await audit(s.id, "staff.remove", id);
  return done("/admin/team", "Access removed.");
}

export async function documentLink(verificationId: string): Promise<{ url?: string; message?: string }> {
  const s = await requireStaff("verifications");
  const db = createAdminClient();
  const { data: v } = await db.from("verifications").select("document_path").eq("id", verificationId).single();
  if (!v) return { message: "Document no longer available." };
  const { data } = await db.storage.from("verification-docs").createSignedUrl(v.document_path, 120);
  await audit(s.id, "verification.view_document", verificationId);
  return { url: data?.signedUrl };
}
