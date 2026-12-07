import type { Metadata } from "next";
import { MapApp } from "@/components/search/MapApp";

export const metadata: Metadata = {
  title: "Find a room",
  description: "Browse rooms and roommates on the map across Nairobi and Kiambu. Prices are per person.",
};

export default async function MapPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <MapApp initialQ={(q ?? "").slice(0, 80)} />;
}
