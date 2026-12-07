"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BadgeCheck, Calendar, Check, CheckCheck, ImagePlus, MapPin, MoreVertical, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { processPhoto } from "@/lib/images";
import { PinScene } from "@/components/illustrations/Scenes";
import { appHref } from "@/config/brand";
import { cn, formatKES } from "@/lib/utils";

export type Msg = { id: string; conversation_id: string; sender_id: string; kind: "text" | "photo" | "location" | "viewing" | "system"; body: string | null; media_url: string | null; created_at: string; lat: number | null; lng: number | null };
type Person = { id: string; name: string; verified: boolean; lastRead: string; blocked: boolean; sharePhone: boolean };
type Viewing = { id: string; proposed_at: string; status: string; requester_id: string };
type Listing = { id: string; title: string; area: string | null; price_from: number; owner_id: string; lat: number; lng: number; address: string | null; cover: string | null } | null;

// Photos come from short-lived private links, so the image optimiser cannot be used here.
/* eslint-disable-next-line @next/next/no-img-element */
const Img = (p: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...p} alt={p.alt ?? ""} />;

const COLS = "id, conversation_id, sender_id, kind, body, media_url, created_at, lat, lng";
const REPORTS = ["Scam or asking for money", "Harassment", "Fake profile", "Other"];
const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
const when = (iso: string) => new Date(iso).toLocaleString("en-KE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function Thread({ meId, convId, isGroup, people, listing, initialMessages, initialViewings, sharedPhone, openViewing }: {
  meId: string; convId: string; isGroup: boolean; people: Person[]; listing: Listing; initialMessages: Msg[]; initialViewings: Viewing[]; sharedPhone: string | null; openViewing: boolean;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [msgs, setMsgs] = useState(initialMessages);
  const [viewings, setViewings] = useState(() => new Map(initialViewings.map((v) => [v.id, v])));
  const [ppl, setPpl] = useState(people);
  const [phone, setPhone] = useState(sharedPhone);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState<null | "viewing" | "report" | "location">(openViewing && listing ? "viewing" : null);
  const [when_, setWhen] = useState("");
  const [reason, setReason] = useState(REPORTS[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [urls, setUrls] = useState<Record<string, string>>({});
  const end = useRef<HTMLDivElement>(null);
  const chan = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = useRef(0);

  const me = ppl.find((p) => p.id === meId)!;
  const others = ppl.filter((p) => p.id !== meId);
  const title = isGroup ? listing?.title ?? "House chat" : others[0]?.name ?? "Chat";
  const blocked = ppl.some((p) => p.blocked);
  const isOwner = listing?.owner_id === meId;
  const nameOf = (id: string) => ppl.find((p) => p.id === id)?.name ?? "Someone";

  const markRead = useCallback(() => { supabase.from("conversation_members").update({ last_read_at: new Date().toISOString() }).eq("conversation_id", convId).eq("user_id", meId).then(() => {}); }, [supabase, convId, meId]);

  useEffect(() => {
    markRead();
    const ch = supabase.channel(`conv-${convId}`, { config: { broadcast: { self: false } } })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${convId}` }, async (payload) => {
        const { data } = await supabase.from("messages_view").select(COLS).eq("id", (payload.new as { id: string }).id).single();
        if (!data) return;
        setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data as Msg]));
        if (data.sender_id !== meId) markRead();
        if (data.kind === "viewing") { const { data: v } = await supabase.from("viewing_requests").select("id, proposed_at, status, requester_id").eq("id", data.body).single(); if (v) setViewings((x) => new Map(x).set(v.id, v)); }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members", filter: `conversation_id=eq.${convId}` }, (payload) => {
        const r = payload.new as { user_id: string; last_read_at: string; blocked: boolean; share_phone: boolean };
        setPpl((p) => p.map((x) => (x.id === r.user_id ? { ...x, lastRead: r.last_read_at, blocked: r.blocked, sharePhone: r.share_phone } : x)));
        supabase.rpc("shared_phone", { p_conv: convId }).then(({ data }) => setPhone(data ?? null));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "viewing_requests", filter: `conversation_id=eq.${convId}` }, (payload) => {
        const v = payload.new as Viewing; setViewings((x) => new Map(x).set(v.id, { ...x.get(v.id), ...v } as Viewing));
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.user === meId) return;
        setTyping(true);
        if (typingTimer.current) clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => setTyping(false), 3000);
      })
      .subscribe();
    chan.current = ch;
    return () => { supabase.removeChannel(ch); };
  }, [supabase, convId, meId, markRead]);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length, typing]);

  // Photos are private: fetch short-lived links for each one.
  useEffect(() => {
    msgs.filter((m) => m.kind === "photo" && m.media_url && !urls[m.media_url]).forEach(async (m) => {
      const { data } = await supabase.storage.from("chat-media").createSignedUrl(m.media_url!, 3600);
      if (data) setUrls((u) => ({ ...u, [m.media_url!]: data.signedUrl }));
    });
  }, [msgs, urls, supabase]);

  function onType(v: string) {
    setText(v);
    if (Date.now() - lastTypingSent.current > 2000) { lastTypingSent.current = Date.now(); chan.current?.send({ type: "broadcast", event: "typing", payload: { user: meId } }); }
  }

  async function insert(row: Record<string, unknown>) {
    setErr("");
    const { data, error } = await supabase.from("messages").insert({ conversation_id: convId, sender_id: meId, ...row }).select("id").single();
    if (error || !data) { setErr(error?.message.includes("rate_limited") ? "You are sending messages too fast. Wait a moment." : blocked ? "This chat is blocked." : "Message not sent. Try again."); return false; }
    const { data: full } = await supabase.from("messages_view").select(COLS).eq("id", data.id).single();
    if (full) setMsgs((m) => (m.some((x) => x.id === full.id) ? m : [...m, full as Msg]));
    fetch("/api/chat/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messageId: data.id }) }).catch(() => {});
    return true;
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    if (!(await insert({ kind: "text", body }))) setText(body);
  }

  async function sendPhoto(file: File | undefined) {
    if (!file) return;
    setBusy(true); setErr("");
    try {
      const { blob } = await processPhoto(file, 1400);
      const path = `${meId}/${convId}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from("chat-media").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      await insert({ kind: "photo", media_url: path });
    } catch { setErr("The photo could not be sent."); }
    setBusy(false);
  }

  function shareMyLocation() {
    setSheet(null); setBusy(true); setErr("");
    navigator.geolocation.getCurrentPosition(
      async (p) => { await insert({ kind: "location", body: "My location", location: `SRID=4326;POINT(${p.coords.longitude} ${p.coords.latitude})` }); setBusy(false); },
      () => { setErr("We could not get your location."); setBusy(false); },
      { timeout: 10000 },
    );
  }

  async function shareExactAddress() {
    setMenu(false);
    if (!listing) return;
    await insert({ kind: "location", body: listing.address ? `Exact address: ${listing.address}` : "Exact address of the house", location: `SRID=4326;POINT(${listing.lng} ${listing.lat})` });
  }

  async function requestViewing(e: React.FormEvent) {
    e.preventDefault();
    if (!when_) return;
    setBusy(true); setErr("");
    const { error } = await supabase.rpc("request_viewing", { p_conv: convId, p_at: new Date(when_).toISOString() });
    setBusy(false);
    if (error) return setErr(error.message.includes("past_time") ? "Pick a time in the future." : "Could not send the request.");
    setSheet(null); setWhen("");
    const { data } = await supabase.from("messages_view").select(COLS).eq("conversation_id", convId).eq("kind", "viewing").order("created_at", { ascending: false }).limit(1).single();
    if (data) { setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data as Msg])); const { data: v } = await supabase.from("viewing_requests").select("id, proposed_at, status, requester_id").eq("id", data.body).single(); if (v) setViewings((x) => new Map(x).set(v.id, v)); }
  }

  async function respond(id: string, accept: boolean) {
    const { error } = await supabase.rpc("respond_viewing", { p_id: id, p_accept: accept });
    if (error) return setErr("Could not answer that request.");
    setViewings((x) => new Map(x).set(id, { ...x.get(id)!, status: accept ? "accepted" : "declined" }));
    const { data } = await supabase.from("messages_view").select(COLS).eq("conversation_id", convId).eq("kind", "system").order("created_at", { ascending: false }).limit(1).single();
    if (data) setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data as Msg]));
  }

  async function togglePhone() {
    setMenu(false);
    const next = !me.sharePhone;
    await supabase.from("conversation_members").update({ share_phone: next }).eq("conversation_id", convId).eq("user_id", meId);
    setPpl((p) => p.map((x) => (x.id === meId ? { ...x, sharePhone: next } : x)));
    const { data } = await supabase.rpc("shared_phone", { p_conv: convId });
    setPhone(data ?? null);
    setInfo(next ? "You agreed to share your number. It appears once they agree too." : "You stopped sharing your number.");
  }

  async function toggleBlock() {
    setMenu(false);
    const next = !me.blocked;
    const { error } = await supabase.from("conversation_members").update({ blocked: next }).eq("conversation_id", convId).eq("user_id", meId);
    if (!error) { setPpl((p) => p.map((x) => (x.id === meId ? { ...x, blocked: next } : x))); setInfo(next ? "Blocked. Nobody can send messages here." : "Unblocked."); }
  }

  async function report(e: React.FormEvent) {
    e.preventDefault();
    const target = others[0];
    const { error } = await supabase.from("reports").insert({ reporter_id: meId, target_type: "profile", target_id: target?.id ?? convId, reason, details: `Reported from conversation ${convId}` });
    setSheet(null); setInfo(error ? "Could not send the report." : "Thank you. Our team will review this chat.");
  }

  async function confirmRoommate() {
    setMenu(false);
    const { data, error } = await supabase.rpc("confirm_roommate", { p_conv: convId });
    setInfo(error ? "Could not confirm this roommate." : "Confirmed. They are now in your house group chat.");
    if (data) setTimeout(() => (location.href = appHref(`/chats/${data}`)), 900);
  }

  const lastMine = useMemo(() => [...msgs].reverse().find((m) => m.sender_id === meId && m.kind !== "system"), [msgs, meId]);
  const read = lastMine && others.length > 0 && others.every((o) => new Date(o.lastRead) >= new Date(lastMine.created_at));

  const item = "flex min-h-12 w-full items-center gap-2 px-4 text-left text-sm font-semibold hover:bg-primary-soft";
  return (
    <div className="flex h-[calc(100dvh-5rem)] flex-col md:h-dvh">
      <header className="flex items-center gap-2 border-b border-line bg-white px-2 py-2">
        <Link href={appHref("/chats")} aria-label="Back to chats" className="grid size-11 place-items-center rounded-full hover:bg-primary-soft"><ArrowLeft size={20} /></Link>
        <div className="min-w-0 flex-1"><p className="flex items-center gap-1 truncate font-bold">{title}{!isGroup && others[0]?.verified && <BadgeCheck size={15} className="shrink-0 text-primary-dark" aria-label="Verified" />}</p>
          <p className="h-4 text-xs text-primary-dark" aria-live="polite">{typing ? "typing…" : isGroup ? `${ppl.length} people` : ""}</p></div>
        <div className="relative">
          <button type="button" aria-label="Chat options" aria-expanded={menu} onClick={() => setMenu(!menu)} className="grid size-11 place-items-center rounded-full hover:bg-primary-soft"><MoreVertical size={20} /></button>
          {menu && (
            <div className="absolute right-0 top-12 z-20 w-64 overflow-hidden rounded-2xl border border-line bg-white py-1 shadow-lift">
              {!isGroup && <button className={item} onClick={togglePhone}>{me.sharePhone ? "Stop sharing my number" : "Share my phone number"}</button>}
              {isOwner && !isGroup && <button className={item} onClick={shareExactAddress}>Share the exact address</button>}
              {isOwner && !isGroup && <button className={item} onClick={confirmRoommate}>Confirm as roommate</button>}
              <button className={item} onClick={() => { setMenu(false); setSheet("report"); }}>Report</button>
              <button className={cn(item, "text-red-700")} onClick={toggleBlock}>{me.blocked ? "Unblock" : "Block"}</button>
            </div>
          )}
        </div>
      </header>

      {listing && (
        <Link href={appHref(`/listing/${listing.id}`)} className="flex items-center gap-3 border-b border-line bg-background px-3 py-2 hover:bg-primary-soft">
          <span className="size-12 shrink-0 overflow-hidden rounded-xl bg-primary-soft">{listing.cover ? <Img src={listing.cover} alt="" className="size-full object-cover" /> : <PinScene />}</span>
          <span className="min-w-0"><span className="block truncate text-sm font-bold">{listing.title}</span><span className="text-xs text-muted">{listing.area} · {formatKES(listing.price_from)} per person</span></span>
        </Link>
      )}

      <div role="log" aria-label="Messages" className="flex-1 space-y-2 overflow-y-auto bg-background px-3 py-4">
        {phone && <p className="mx-auto w-fit rounded-full bg-primary-soft px-4 py-2 text-sm font-semibold text-primary-dark">Shared number: <a href={`tel:${phone}`} className="underline">{phone}</a></p>}
        {info && <p role="status" className="mx-auto w-fit rounded-full bg-white px-4 py-2 text-sm shadow-soft">{info}</p>}
        {blocked && <p className="mx-auto w-fit rounded-full bg-red-50 px-4 py-2 text-sm text-red-700">This chat is blocked.</p>}
        {msgs.length === 0 && <p className="py-10 text-center text-muted">Say hello. Remember: never pay before you have viewed the house and met the people.</p>}
        {msgs.map((m) => {
          const mine = m.sender_id === meId;
          if (m.kind === "system") return <p key={m.id} className="text-center text-xs text-muted">{m.body}</p>;
          const v = m.kind === "viewing" ? viewings.get(m.body ?? "") : null;
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px] shadow-soft", mine ? "rounded-br-md bg-primary-dark text-white" : "rounded-bl-md bg-white")}>
                {isGroup && !mine && <p className="text-xs font-bold text-primary-dark">{nameOf(m.sender_id)}</p>}
                {m.kind === "text" && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                {m.kind === "photo" && (urls[m.media_url ?? ""] ? <Img src={urls[m.media_url!]} alt="Photo sent in chat" className="max-h-72 rounded-xl" /> : <div className="h-40 w-52 animate-pulse rounded-xl bg-line" />)}
                {m.kind === "location" && m.lat != null && <a href={`https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lng}#map=17/${m.lat}/${m.lng}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 underline"><MapPin size={16} aria-hidden />{m.body ?? "Shared location"}<span className="sr-only"> (opens map)</span></a>}
                {m.kind === "viewing" && v && (
                  <div className="min-w-48"><p className="flex items-center gap-1.5 font-bold"><Calendar size={16} aria-hidden />Viewing request</p><p className="mt-0.5">{when(v.proposed_at)}</p>
                    {v.status === "pending" && !mine && <div className="mt-2 flex gap-2"><button onClick={() => respond(v.id, true)} className="min-h-11 flex-1 rounded-full bg-primary-dark px-4 text-sm font-bold text-white">Accept</button><button onClick={() => respond(v.id, false)} className="min-h-11 flex-1 rounded-full border border-line px-4 text-sm font-bold">Decline</button></div>}
                    {v.status === "pending" && mine && <p className="mt-1 text-xs opacity-80">Waiting for a reply</p>}
                    {v.status !== "pending" && <p className="mt-1 text-xs font-bold uppercase tracking-wide">{v.status}</p>}</div>
                )}
                <p className={cn("mt-0.5 flex items-center justify-end gap-1 text-[10px]", mine ? "text-white/75" : "text-muted")}>{time(m.created_at)}{m.id === lastMine?.id && (read ? <><CheckCheck size={12} aria-hidden /><span>Read</span></> : <><Check size={12} aria-hidden /><span>Sent</span></>)}</p>
              </div>
            </div>
          );
        })}
        {typing && <p className="w-fit rounded-2xl bg-white px-4 py-2 text-sm text-muted shadow-soft" aria-hidden>typing…</p>}
        <div ref={end} />
      </div>

      {err && <p role="alert" className="bg-red-50 px-4 py-2 text-sm text-red-700">{err}</p>}
      <form onSubmit={send} className="flex items-end gap-1.5 border-t border-line bg-white p-2">
        <label className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-primary-soft" title="Send a photo"><ImagePlus size={20} aria-hidden /><span className="sr-only">Send a photo</span><input type="file" accept="image/*" className="sr-only" disabled={busy || blocked} onChange={(e) => { sendPhoto(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <button type="button" aria-label="Share my location" disabled={blocked} onClick={() => setSheet("location")} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-primary-soft disabled:opacity-40"><MapPin size={20} /></button>
        {listing && !isGroup && <button type="button" aria-label="Request a viewing" disabled={blocked} onClick={() => setSheet("viewing")} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-primary-soft disabled:opacity-40"><Calendar size={20} /></button>}
        <label htmlFor="msg" className="sr-only">Message</label>
        <textarea id="msg" rows={1} value={text} onChange={(e) => onType(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} disabled={blocked} placeholder="Write a message" className="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-background px-3 py-2.5" />
        <button aria-label="Send" disabled={!text.trim() || blocked} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-dark text-white disabled:opacity-40"><Send size={18} /></button>
      </form>

      {sheet && (
        <div role="dialog" aria-modal="true" aria-label={sheet === "viewing" ? "Request a viewing" : sheet === "report" ? "Report" : "Share location"} className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setSheet(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-[24px] bg-white p-5 md:rounded-[24px]">
            {sheet === "viewing" && <form onSubmit={requestViewing} className="space-y-4"><h2 className="text-xl font-extrabold">Request a viewing</h2><div><label htmlFor="vt" className="text-sm font-bold">Date and time</label><input id="vt" type="datetime-local" required min={nowLocal()} value={when_} onChange={(e) => setWhen(e.target.value)} className="mt-1.5 min-h-12 w-full rounded-2xl border border-line px-3" /></div><p className="text-sm text-muted">Meet in daylight if you can, and tell a friend where you are going.</p><div className="flex gap-2"><button type="button" onClick={() => setSheet(null)} className="min-h-12 flex-1 rounded-full border border-line font-bold">Cancel</button><button disabled={busy} className="min-h-12 flex-1 rounded-full bg-primary-dark font-bold text-white disabled:opacity-60">Send request</button></div></form>}
            {sheet === "location" && <div className="space-y-4"><h2 className="text-xl font-extrabold">Share your location?</h2><p className="text-muted">Everyone in this chat will see where you are right now. Only share it with people you trust.</p><div className="flex gap-2"><button onClick={() => setSheet(null)} className="min-h-12 flex-1 rounded-full border border-line font-bold">Not now</button><button onClick={shareMyLocation} className="min-h-12 flex-1 rounded-full bg-primary-dark font-bold text-white">Share</button></div></div>}
            {sheet === "report" && <form onSubmit={report} className="space-y-4"><h2 className="text-xl font-extrabold">Report this chat</h2><label htmlFor="rs" className="text-sm font-bold">What is wrong?</label><select id="rs" value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-12 w-full rounded-2xl border border-line px-3">{REPORTS.map((r) => <option key={r}>{r}</option>)}</select><div className="flex gap-2"><button type="button" onClick={() => setSheet(null)} className="min-h-12 flex-1 rounded-full border border-line font-bold">Cancel</button><button className="min-h-12 flex-1 rounded-full bg-foreground font-bold text-white">Send report</button></div></form>}
          </div>
        </div>
      )}
    </div>
  );
}
