import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/env";

const schema = z.object({
  event: z.enum(["page_view", "cta_click"]),
  path: z.string().max(200).regex(/^\/[\w\-/.]*$/),
  target: z.string().max(60).optional(),
  session: z.string().max(40).regex(/^[\w-]+$/),
});

// Privacy-friendly analytics: no cookies, no IP address, no user id. A random per-visit id lets us count visits.
const recent = new Map<string, number[]>();

export async function POST(req: Request) {
  if (!supabaseConfigured || !(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)) return new NextResponse(null, { status: 204 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const { event, path, target, session } = parsed.data;

  const now = Date.now();
  const hits = (recent.get(session) ?? []).filter((t) => now - t < 60_000);
  if (hits.length >= 30) return new NextResponse(null, { status: 429 });
  recent.set(session, [...hits, now]);
  if (recent.size > 5000) recent.clear();

  await createAdminClient().from("page_events").insert({ event, path, target: target ?? null, session_id: session });
  return new NextResponse(null, { status: 204 });
}
