"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { useT } from "@/i18n/LocaleProvider";
import { useSignedIn } from "@/lib/session";
import { appHref, brand } from "@/config/brand";

export function Header() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const signedIn = useSignedIn();
  const links = [
    { href: "#how", label: t("nav.how") },
    { href: "#landlords", label: t("nav.landlords") },
    { href: "#safety", label: t("nav.safety") },
    { href: "/about", label: t("nav.about") },
  ];
  const cta = brand.demoOnly ? "Try the demo" : signedIn ? t("nav.continue") : t("nav.open");

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="Kaa Pamoja by Oduma Corp, home">
          <Logo showCompany />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-muted hover:bg-primary-soft hover:text-foreground">
              {l.label}
            </Link>
          ))}
          <ButtonLink href={appHref()} className="ml-2 min-h-11" track="Open the app">{cta}</ButtonLink>
        </nav>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full border border-line bg-white md:hidden"
          aria-label={t("nav.menu")}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="border-t border-line bg-background px-4 pb-4 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center text-base font-semibold">
              {l.label}
            </Link>
          ))}
          <ButtonLink href={appHref()} className="mt-2 w-full">{cta}</ButtonLink>
        </nav>
      )}
    </header>
  );
}
