"use client";

import { useT } from "@/i18n/LocaleProvider";

export type Testimonial = { name: string; role: string; quote: string };

/** Renders nothing until the admin has added real testimonials. */
export function Testimonials({ items }: { items: Testimonial[] }) {
  const { t } = useT();
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-3xl font-extrabold">{t("test.title")}</h2>
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {items.map((i) => (
          <li key={i.name} className="rounded-card border border-line bg-card p-5 shadow-soft">
            <blockquote>“{i.quote}”</blockquote>
            <p className="mt-3 text-sm font-bold">{i.name} <span className="font-normal text-muted">· {i.role}</span></p>
          </li>
        ))}
      </ul>
    </section>
  );
}
