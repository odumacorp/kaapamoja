import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Thread, type Msg } from "./Thread";

export const metadata: Metadata = { title: "Chat" };

export default async function ChatPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ viewing?: string }> }) {
  const { id } = await params;
  const { viewing } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/app/sign-in?next=/app/chats/${id}`);

  const { data: conv } = await supabase.from("conversations").select("id, listing_id, is_group").eq("id", id).maybeSingle();
  if (!conv) notFound();

  const [{ data: members }, { data: messages }, { data: viewings }, { data: phone }] = await Promise.all([
    supabase.from("conversation_members").select("user_id, last_read_at, blocked, share_phone, profiles(first_name, phone_verified, id_verified, landlord_verified)").eq("conversation_id", id),
    supabase.from("messages_view").select("*").eq("conversation_id", id).order("created_at").limit(300),
    supabase.from("viewing_requests").select("id, proposed_at, status, requester_id").eq("conversation_id", id),
    supabase.rpc("shared_phone", { p_conv: id }),
  ]);

  let listing = null as null | { id: string; title: string; area: string | null; price_from: number; owner_id: string; lat: number; lng: number; address: string | null; cover: string | null };
  if (conv.listing_id) {
    const [{ data: l }, { data: ph }] = await Promise.all([
      supabase.from("listings_view").select("id, title, area, price_from, owner_id, lat, lng, address, exact_visible").eq("id", conv.listing_id).maybeSingle(),
      supabase.from("listing_photos").select("url").eq("listing_id", conv.listing_id).order("position").limit(1),
    ]);
    if (l) listing = { ...l, cover: ph?.[0]?.url ?? null };
  }

  const people = (members ?? []).map((m) => {
    const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    return { id: m.user_id, name: p?.first_name ?? "Someone", verified: Boolean(p?.phone_verified || p?.id_verified || p?.landlord_verified), lastRead: m.last_read_at, blocked: m.blocked, sharePhone: m.share_phone };
  });

  return <Thread meId={user.id} convId={id} isGroup={conv.is_group} people={people} listing={listing} initialMessages={(messages ?? []) as Msg[]} initialViewings={viewings ?? []} sharedPhone={phone ?? null} openViewing={viewing === "1"} />;
}
