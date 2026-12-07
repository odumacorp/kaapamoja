"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { HeroSceneLoader } from "./HeroSceneLoader";
import { HeroChips } from "./HeroChips";
import { Skyline } from "./Skyline";
import { useT } from "@/i18n/LocaleProvider";
import { appHref } from "@/config/brand";

export function Hero({ title, sub, areas = [] }: { title?: string; sub?: string; areas?: string[] }) {
  const { t, locale } = useT();
  const router = useRouter();
  const [q, setQ] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `${appHref("/map")}?q=${encodeURIComponent(term)}` : appHref("/map"));
  }

  return (
    <section className="hero-gradient relative overflow-hidden">
      <span aria-hidden className="drift pointer-events-none absolute -left-24 top-10 size-72 rounded-full bg-accent/25 blur-3xl" />
      <span aria-hidden className="drift pointer-events-none absolute -right-20 top-0 size-80 rounded-full bg-sky/30 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pb-32 pt-10 sm:pb-40 md:grid-cols-2 md:pt-16 lg:pb-48">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">{locale === "en" && title ? title : t("hero.title")}</h1>
          <p className="mt-4 max-w-lg text-lg text-muted">{locale === "en" && sub ? sub : t("hero.sub")}</p>
          <form onSubmit={submit} role="search" className="mt-7 flex max-w-lg items-center gap-2 rounded-full border border-line bg-white p-1.5 shadow-soft">
            <label htmlFor="hero-search" className="sr-only">{t("hero.searchLabel")}</label>
            <Search aria-hidden className="ml-3 shrink-0 text-muted" size={20} />
            <input
              id="hero-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("hero.searchPlaceholder")}
              className="min-h-11 w-full min-w-0 bg-transparent px-1 text-base outline-none placeholder:text-muted"
            />
            <button type="submit" data-track="Hero search" className="min-h-11 rounded-full bg-primary-dark px-5 text-sm font-bold text-white hover:bg-[#17705f]">
              {t("hero.searchBtn")}
            </button>
          </form>
          {areas.length > 0 && <ul className="mt-3 flex flex-wrap gap-2" aria-label="Popular areas">{areas.map((a) => <li key={a}><Link href={`${appHref("/map")}?q=${encodeURIComponent(a)}`} data-track={`Area: ${a}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-primary-soft">{a}</Link></li>)}</ul>}
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href={appHref("/map")} track="Find a room">{t("hero.find")}</ButtonLink>
            <ButtonLink href={appHref("/post")} variant="accent" track="Post a room">{t("hero.post")}</ButtonLink>
            <ButtonLink href="/demo" variant="ghost" track="Try the demo">Try the demo</ButtonLink>
          </div>
        </div>
        <div className="relative flex justify-center">
          <HeroSceneLoader targetId="hero-3d" />
          <HeroChips />
        </div>
      </div>
      <Skyline />
    </section>
  );
}
