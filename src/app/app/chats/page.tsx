import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChatList } from "./ChatList";

export const metadata: Metadata = { title: "Chats" };

export default async function Chats() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/chats");
  const { data } = await supabase.rpc("conversation_list");
  return <ChatList userId={user.id} initial={data ?? []} vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />;
}
