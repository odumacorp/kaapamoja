"use client";

import Link from "next/link";
import { Logo, OdumaWordmark } from "@/components/brand/Logo";
import { LangToggle } from "./LangToggle";
import { useT } from "@/i18n/LocaleProvider";
import { brand } from "@/config/brand";

export function Footer() {
  const { t } = useT();
  const year = new Date().getFullYear();
  const link = "flex min-h-11 items-center text-sm font-medium text-muted hover:text-foreground";
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo showCompany />
          <p className="mt-3 max-w-xs text-sm text-muted">{brand.description}</p>
          <div className="mt-4 flex items-center gap-2 text-sm text-muted">{t("foot.by")} <OdumaWordmark /></div>
        </div>
        <nav aria-label="Footer">
          <a href={brand.company.url} target="_blank" rel="noopener noreferrer" className={link}>odumacorp.com</a>
          <Link href={brand.links.contact} className={link}>{t("foot.contact")}</Link>
          <Link href={brand.links.privacy} className={link}>{t("foot.privacy")}</Link>
          <Link href={brand.links.terms} className={link}>{t("foot.terms")}</Link>
        </nav>
        <div><LangToggle /></div>
      </div>
      <p className="border-t border-line px-4 py-4 text-center text-sm text-muted">
        © {year} {brand.company.name}. {t("foot.rights")}
      </p>
    </footer>
  );
}
