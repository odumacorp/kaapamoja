"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";
import { Heart, Home, Map, MessageCircle, PlusCircle, User } from "lucide-react";
import { appHref } from "@/config/brand";
import { cn } from "@/lib/utils";

const items: { href: string; label: string; icon: typeof Map; root?: boolean }[] = [
  { href: "/", label: "Home", icon: Home, root: true },
  { href: "/map", label: "Map", icon: Map },
  { href: "/saved", label: "Saved", icon: Heart },
  { href: "/post", label: "Post", icon: PlusCircle },
  { href: "/chats", label: "Chats", icon: MessageCircle },
  { href: "/profile", label: "Profile", icon: User },
];
const HIDE_ON = ["/app/sign-in", "/app/onboarding", "/app/auth"];

function useUnread() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = createClient();
    const load = async () => { const { data } = await supabase.rpc("unread_total"); setN(typeof data === "number" ? data : 0); };
    load();
    const ch = supabase.channel("nav-unread")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, load)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);
  return n;
}

export function AppNav() {
  const pathname = usePathname();
  const unread = useUnread();
  if (HIDE_ON.some((p) => pathname.startsWith(p)) || pathname === "/app") return null;
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:inset-x-auto md:inset-y-0 md:left-0 md:w-24 md:border-r md:border-t-0">
      <ul className="mx-auto flex max-w-lg justify-around md:h-full md:flex-col md:justify-start md:gap-2 md:pt-6">
        {items.map(({ href, label, icon: Icon, root }) => {
          const full = root ? "/" : appHref(href);
          const active = !root && pathname.startsWith(full);
          return (
            <li key={href}>
              <Link
                href={full}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 min-w-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-3 text-[11px] font-semibold",
                  active ? "text-primary-dark" : "text-muted hover:text-foreground",
                )}
              >
                <span className="relative">
                  <Icon size={22} aria-hidden strokeWidth={active ? 2.6 : 2} />
                  {href === "/chats" && unread > 0 && <span aria-label={`${unread} unread`} className="absolute -right-2 -top-1.5 grid min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold leading-4 text-white">{unread > 9 ? "9+" : unread}</span>}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
