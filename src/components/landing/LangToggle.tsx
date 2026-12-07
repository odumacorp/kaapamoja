"use client";

import { useT } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export function LangToggle({ className }: { className?: string }) {
  const { locale, setLocale, t } = useT();
  return (
    <div role="group" aria-label={t("foot.lang")} className={cn("inline-flex rounded-full border border-line bg-white p-1", className)}>
      {(["en", "sw"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={cn(
            "min-h-11 min-w-12 rounded-full px-3 text-sm font-bold transition-colors",
            locale === l ? "bg-primary-dark text-white" : "text-muted hover:text-foreground",
          )}
        >
          {l === "en" ? "English" : "Kiswahili"}
        </button>
      ))}
    </div>
  );
}
