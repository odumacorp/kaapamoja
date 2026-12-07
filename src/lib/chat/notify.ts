import "server-only";
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { brand } from "@/config/brand";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const EMAIL_GAP_MS = 30 * 60 * 1000;

export const pushConfigured = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

/** Tell the other people in a conversation about a new message, by push and (at most every 30 minutes) by email. */
export async function notifyRecipients(opts: { conversationId: string; senderId: string; senderName: string; preview: string; messageAt: string }) {
  const admin = createAdminClient();
  const { data: members } = await admin.from("conversation_members").select("user_id, last_read_at, last_emailed_at").eq("conversation_id", opts.conversationId).neq("user_id", opts.senderId);
  if (!members?.length) return;
  const url = `${brand.siteUrl}/app/chats/${opts.conversationId}`;

  if (pushConfigured) {
    webpush.setVapidDetails(`mailto:${brand.support.email}`, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth, user_id").in("user_id", members.map((m) => m.user_id));
    await Promise.all((subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: opts.senderName, body: opts.preview, url: `/app/chats/${opts.conversationId}` }));
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
      }
    }));
  }

  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return;
  for (const m of members) {
    if (new Date(m.last_read_at) >= new Date(opts.messageAt)) continue;
    if (m.last_emailed_at && Date.now() - new Date(m.last_emailed_at).getTime() < EMAIL_GAP_MS) continue;
    const { data } = await admin.auth.admin.getUserById(m.user_id);
    const to = data.user?.email;
    if (!to) continue;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to, subject: `New message from ${opts.senderName} on ${brand.name}`,
        html: `<p>${escapeHtml(opts.senderName)} sent you a message:</p><blockquote>${escapeHtml(opts.preview)}</blockquote><p><a href="${url}">Open the chat</a></p><p style="color:#6b7280;font-size:12px">${brand.name} by ${brand.company.name}</p>`,
      }),
    });
    if (res.ok) await admin.from("conversation_members").update({ last_emailed_at: new Date().toISOString() }).eq("conversation_id", opts.conversationId).eq("user_id", m.user_id);
  }
}

/** Push (and email, if configured) to one person. Used for reminders and saved-search alerts. */
export async function notifyUser(userId: string, title: string, body: string, path: string) {
  const admin = createAdminClient();
  const url = `${brand.siteUrl}${path}`;
  let pushed = false;
  if (pushConfigured) {
    webpush.setVapidDetails(`mailto:${brand.support.email}`, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);
    for (const s of subs ?? []) {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, url: path })); pushed = true; }
      catch (e) { const c = (e as { statusCode?: number }).statusCode; if (c === 404 || c === 410) await admin.from("push_subscriptions").delete().eq("id", s.id); }
    }
  }
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (key && from) {
    const { data } = await admin.auth.admin.getUserById(userId);
    const to = data.user?.email;
    if (to) await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to, subject: title, html: `<p>${escapeHtml(body)}</p><p><a href="${url}">Open ${brand.name}</a></p><p style="color:#6b7280;font-size:12px">${brand.name} by ${brand.company.name}</p>` }) });
  }
  return pushed;
}
