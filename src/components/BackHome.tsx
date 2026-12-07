"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Home } from "lucide-react";
import { appHref } from "@/config/brand";

/** Back and Home, shown at the top of app pages that do not already have their own. */
export function BackHome({ fallback = appHref("/map"), className = "" }: { fallback?: string; className?: string }) {
  const router = useRouter();
  const goBack = () => (window.history.length > 1 ? router.back() : router.push(fallback));
  const pill = "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-sm font-bold shadow-soft hover:bg-primary-soft";
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button type="button" onClick={goBack} className={pill}><ArrowLeft size={16} aria-hidden />Back</button>
      <Link href="/" className={pill}><Home size={16} aria-hidden />Home</Link>
    </div>
  );
}

/** The bar shown on app pages. The map and chat threads have their own controls. */
export function AppTopBar() {
  const path = usePathname();
  const hidden = path === "/app" || path === "/app/map" || path.startsWith("/app/chats/") || path.startsWith("/app/auth");
  if (hidden) return null;
  return (
    <div className="sticky top-0 z-30 border-b border-line bg-background/90 px-3 py-2 backdrop-blur">
      <BackHome />
    </div>
  );
}
