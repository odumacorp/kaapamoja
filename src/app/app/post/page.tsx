import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Wizard } from "@/components/post/Wizard";
import { emptyDraft, type Draft } from "@/lib/listing/types";

export const metadata: Metadata = { title: "Post a room" };

export default async function PostPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/post");

  const { data: me } = await supabase.from("profiles").select("id, first_name, age_range, occupation, campus, bio, habits, phone_verified, id_verified, photo_url, onboarded").eq("id", user.id).single();
  if (!me) redirect("/app/sign-in");
  if (!me.onboarded) redirect("/app/onboarding?next=/app/post");

  let initial: Draft | undefined;
  if (edit) {
    const [{ data: l }, { data: photos }] = await Promise.all([
      supabase.from("listings_view").select("*").eq("id", edit).eq("owner_id", user.id).maybeSingle(),
      supabase.from("listing_photos").select("url, blur_data, image_hash").eq("listing_id", edit).order("position"),
    ]);
    if (l) {
      initial = {
        ...emptyDraft(), id: l.id, lat: l.lat, lng: l.lng, address: l.address ?? "", area: l.area ?? "", public_exact: l.public_exact,
        photos: (photos ?? []).map((p) => ({ url: p.url, blur: p.blur_data ?? "", hash: p.image_hash ?? "" })),
        house: l.house ?? "2br", furnished: l.furnished, available_from: l.available_from ?? "", total_rent: l.total_rent, deposit: l.deposit ?? 0,
        utilities: l.utilities ?? {}, utilities_split_separately: l.utilities_split_separately, people_total: l.people_total, spots_open: l.spots_open,
        split: l.split, rooms: l.rooms ?? [], gender_pref: l.gender_pref, contact_pref: l.contact_pref, rules: l.rules ?? {},
        rules_text: l.rules_text ?? "", title: l.title, description: l.description ?? "",
      };
    }
  }
  const { data: mp } = await supabase.from("app_settings").select("value").eq("key", "max_photos").maybeSingle();
  const maxPhotos = typeof mp?.value === "number" ? mp.value : 15;
  return <Wizard me={me} initial={initial} maxPhotos={maxPhotos} />;
}
