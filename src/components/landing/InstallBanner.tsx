"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useT } from "@/i18n/LocaleProvider";

type InstallEvent = Event & { prompt: () => Promise<void> };

export function InstallBanner({ showBadges }: { showBadges: boolean }) {
  const { t } = useT();
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const h = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col items-start gap-4 rounded-[24px] bg-primary-dark p-6 text-white md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <h2 className="text-2xl font-extrabold">{t("install.title")}</h2>
          <p className="mt-1 text-white/85">{t("install.sub")}</p>
          {ios && <p className="mt-2 text-sm text-white/85">{t("install.ios")}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {evt && (
            <button type="button" onClick={() => evt.prompt()} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 font-bold text-primary-dark">
              <Download size={18} aria-hidden /> {t("install.btn")}
            </button>
          )}
          {showBadges && ["App Store", "Google Play"].map((s) => (
            <span key={s} className="rounded-xl border border-white/40 px-4 py-2 text-sm">
              <span className="block text-[11px] uppercase tracking-wide text-white/80">{t("badge.soon")}</span>{s}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
