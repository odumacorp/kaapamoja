"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { dictionaries, type Key, type Locale } from "./dictionaries";

type Ctx = { locale: Locale; setLocale: (l: Locale) => void; t: (k: Key) => string };
const LocaleContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "kp-locale";

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "sw" || saved === "en") setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const t = useCallback((k: Key) => dictionaries[locale][k], [locale]);

  return <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>;
}

export function useT() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useT must be used inside LocaleProvider");
  return ctx;
}
