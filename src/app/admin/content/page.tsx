import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { AREAS } from "@/lib/areas";
import { ContentForms } from "./ContentForms";

export const metadata: Metadata = { title: "Landing page" };

export default async function Content() {
  await requireStaff("content");
  const db = createAdminClient();
  const [{ data: content }, { data: faqs }, { data: testimonials }, { data: settings }] = await Promise.all([
    db.from("landing_content").select("key, value"),
    db.from("faqs").select("id, question, answer, position, published").order("position"),
    db.from("testimonials").select("id, name, role, quote, published").order("name"),
    db.from("app_settings").select("key, value").in("key", ["stats_threshold", "show_store_badges"]),
  ]);
  const c = Object.fromEntries((content ?? []).map((r) => [r.key, r.value]));
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value]));
  return <ContentForms hero={c.hero ?? { title: "", subtitle: "" }} tips={c.safety_tips ?? []} areas={c.featured_areas ?? []} allAreas={[...AREAS]} faqs={faqs ?? []} testimonials={testimonials ?? []} threshold={s.stats_threshold ?? { rooms: 50, areas: 8 }} badges={s.show_store_badges === true} />;
}
