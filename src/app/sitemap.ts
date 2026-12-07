import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { getMapPreviewListings } from "@/data/landing";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = brand.siteUrl;
  const listings = await getMapPreviewListings();
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...["/about", "/contact", "/privacy", "/terms"].map((p) => ({ url: `${base}${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
    { url: `${base}/app/map`, changeFrequency: "daily", priority: 0.8 },
    ...listings.map((l) => ({ url: `${base}/app/listing/${l.id}`, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
