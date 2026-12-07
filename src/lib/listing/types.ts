import { z } from "zod";

export const HOUSE = ["bedsitter", "studio", "1br", "2br", "3br_plus", "maisonette"] as const;
export const HOUSE_LABEL: Record<(typeof HOUSE)[number], string> = {
  bedsitter: "Bedsitter", studio: "Studio", "1br": "1 bedroom", "2br": "2 bedroom", "3br_plus": "3+ bedroom", maisonette: "Maisonette",
};
export const UTILITIES = [["water", "Water"], ["electricity", "Electricity tokens"], ["wifi", "Wi-Fi"], ["garbage", "Garbage"], ["security", "Security"]] as const;
export const RULES = [["no_smoking", "No smoking"], ["pets_ok", "Pets OK"], ["guests_ok", "Overnight guests OK"], ["quiet_hours", "Quiet hours"], ["cleaning_rota", "Cleaning rota"], ["shared_cooking", "Shared cooking"], ["no_alcohol", "No alcohol"]] as const;
export const SPLITS = [["equal", "Equal"], ["by_room", "By room"], ["percent", "Custom %"], ["fixed", "Fixed amounts"]] as const;

export type Room = {
  name: string;
  /** Weight for the by-room split; also the share (percent) or amount (fixed) for those methods. */
  weight: number;
  percent: number;
  fixed: number;
  occupant: string | null; // null = available
  /** Footprint on the 3D floor plan, in metres. */
  w: number;
  d: number;
};

export type Draft = {
  id?: string;
  lat: number | null;
  lng: number | null;
  address: string;
  area: string;
  public_exact: boolean;
  photos: { url: string; blur: string; hash: string }[]; // cover is index 0
  house: (typeof HOUSE)[number];
  furnished: boolean;
  available_from: string;
  total_rent: number;
  deposit: number;
  utilities: Record<string, { included: boolean; amount: number }>;
  utilities_split_separately: boolean;
  people_total: number;
  spots_open: number;
  split: "equal" | "by_room" | "percent" | "fixed";
  rooms: Room[];
  gender_pref: "any" | "women" | "men" | "mixed";
  contact_pref: "everyone" | "verified" | "students" | "professionals";
  rules: Record<string, boolean>;
  rules_text: string;
  title: string;
  description: string;
};

export const emptyDraft = (): Draft => ({
  lat: null, lng: null, address: "", area: "", public_exact: false, photos: [],
  house: "2br", furnished: false, available_from: "", total_rent: 0, deposit: 0,
  utilities: {}, utilities_split_separately: false, people_total: 2, spots_open: 1,
  split: "equal", rooms: [], gender_pref: "any", contact_pref: "everyone", rules: {}, rules_text: "", title: "", description: "",
});

export const publishSchema = z.object({
  lat: z.number({ message: "Drop a pin on the map" }), lng: z.number(),
  area: z.string().min(2, "Add the neighbourhood"),
  photos: z.array(z.any()).min(1, "Add at least one photo"),
  total_rent: z.number().min(1000, "Enter the total monthly rent"),
  people_total: z.number().int().min(2).max(8),
  spots_open: z.number().int().min(1),
  title: z.string().min(5, "Give your listing a short title").max(80),
}).refine((d) => d.spots_open <= d.people_total, { message: "Open spots cannot exceed the number of people" });
