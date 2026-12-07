import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { brand } from "@/config/brand";
import { SettingsForms } from "./SettingsForms";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  await requireStaff("settings");
  const { data } = await createAdminClient().from("app_settings").select("key, value");
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return <SettingsForms prices={s.boost_prices ?? { "3": 300, "7": 600, "30": 2000 }} maxPhotos={s.max_photos ?? 15} expiry={s.listing_expiry_days ?? 30}
    moderation={s.moderation ?? { keywords: [], profanity: [], duplicate_photos: true }} brandOverrides={s.brand_overrides ?? {}} defaults={{ name: brand.name, support: brand.support.email, company: brand.company.url }} />;
}
