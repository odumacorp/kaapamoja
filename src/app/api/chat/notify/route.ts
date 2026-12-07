import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { notifyRecipients } from "@/lib/chat/notify";

const body = z.object({ messageId: z.string().uuid() });

/**
 * Called by the sender's browser after a message is saved. The message is read back with the
 * sender's own session, so only a real message they sent can trigger a notification.
 */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const { data: m } = await supabase.from("messages_view").select("id, conversation_id, sender_id, kind, body, created_at").eq("id", parsed.data.messageId).maybeSingle();
  if (!m || m.sender_id !== user.id || m.kind === "system") return NextResponse.json({ error: "not_found" }, { status: 404 });
  // Only notify for fresh messages, so this cannot be used to replay old ones.
  if (Date.now() - new Date(m.created_at).getTime() > 60_000) return NextResponse.json({ ok: true, skipped: true });

  const { data: me } = await supabase.from("profiles").select("first_name").eq("id", user.id).single();
  const preview = m.kind === "photo" ? "Sent a photo" : m.kind === "location" ? "Shared a location" : m.kind === "viewing" ? "Asked to view the house" : (m.body ?? "").slice(0, 120);
  await notifyRecipients({ conversationId: m.conversation_id, senderId: user.id, senderName: me?.first_name ?? "Someone", preview, messageAt: m.created_at });
  return NextResponse.json({ ok: true });
}
