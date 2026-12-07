"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useMemo } from "react";
import { BadgeCheck, Bell, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ChatScene } from "@/components/illustrations/Scenes";
import { appHref } from "@/config/brand";
import { cn } from "@/lib/utils";
import { enablePush } from "@/lib/chat/push";

export type ConvRow = {
  id: string; listing_id: string | null; listing_title: string | null; listing_cover: string | null; is_group: boolean;
  other_id: string | null; other_name: string | null; other_verified: boolean; last_body: string | null; last_kind: string | null; last_at: string; unread: number;
};

export const preview = (c: Pick<ConvRow, "last_kind" | "last_body">) =>
  c.last_kind === "photo" ? "Sent a photo" : c.last_kind === "location" ? "Shared a location" : c.last_kind === "viewing" ? "Viewing request" : c.last_body ?? "Say hello";

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.round(m / 60)}h`;
  return new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "short" });
}

export function ChatList({ userId, initial, vapidKey }: { userId: string; initial: ConvRow[]; vapidKey: string }) {
  const [rows, setRows] = useState(initial);
  const [push, setPush] = useState<"unknown" | "on" | "off" | "blocked">("unknown");
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const refresh = async () => { const { data } = await supabase.rpc("conversation_list"); if (data) setRows(data); };
    const ch = supabase.channel(`chats-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members" }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [supabase, userId]);

  useEffect(() => {
    if (typeof Notification === "undefined") return;
    setPush(Notification.permission === "denied" ? "blocked" : Notification.permission === "granted" ? "on" : "off");
  }, []);

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Chats</h1>
        {vapidKey && push === "off" && (
          <button type="button" onClick={async () => setPush((await enablePush(vapidKey)) ? "on" : "blocked")} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-sm font-semibold"><Bell size={16} aria-hidden />Turn on notifications</button>
        )}
      </div>
      {push === "blocked" && <p className="mt-2 text-sm text-muted">Notifications are blocked in your browser settings.</p>}
      {rows.length === 0 ? (
        <div className="mt-10 text-center"><div className="mx-auto w-56"><ChatScene /></div><p className="mt-4 font-bold">No conversations yet</p><p className="text-muted">Message a host from any listing and it will show up here.</p>
          <Link href={appHref("/map")} className="mt-4 inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Find a room</Link></div>
      ) : (
        <ul className="mt-5 space-y-2">
          {rows.map((c) => (
            <li key={c.id}>
              <Link href={appHref(`/chats/${c.id}`)} className="flex min-h-[72px] items-center gap-3 rounded-card border border-line bg-card p-3 shadow-soft hover:bg-primary-soft">
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-lavender/40 font-extrabold">
                  {c.is_group ? <Users size={20} aria-hidden /> : (c.other_name ?? "?").slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 font-bold">{c.other_name ?? "Someone"}{c.other_verified && <BadgeCheck size={14} className="text-primary-dark" aria-label="Verified" />}</span>
                  {c.listing_title && <span className="block truncate text-xs text-muted">{c.listing_title}</span>}
                  <span className={cn("block truncate text-sm", c.unread ? "font-bold" : "text-muted")}>{preview(c)}</span>
                </span>
                <span className="flex flex-col items-end gap-1 text-xs text-muted">{ago(c.last_at)}{c.unread > 0 && <span aria-label={`${c.unread} unread`} className="grid min-w-6 place-items-center rounded-full bg-primary-dark px-1.5 py-0.5 text-[11px] font-extrabold text-white">{c.unread}</span>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
