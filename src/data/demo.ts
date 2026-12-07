import type { Room } from "@/lib/listing/types";
import type { Result } from "@/lib/search/types";
import { computeShares } from "@/lib/listing/split";

/**
 * Sample listings for the try-it-out page. They are made up: the places are real neighbourhoods,
 * but no listing, person or price here is a real offer.
 */
export type DemoListing = {
  id: string; title: string; area: string; lat: number; lng: number; house: Result["house"]; furnished: boolean;
  total_rent: number; split: "equal" | "by_room" | "percent" | "fixed"; gender_pref: Result["gender_pref"];
  available_from: string; rules: Record<string, boolean>; about: string; rooms: Room[];
};

const room = (name: string, occupant: string | null, w: number, d: number, weight = 1): Room => ({ name, occupant, w, d, weight, percent: 0, fixed: 0 });

export const DEMO_LISTINGS: DemoListing[] = [
  { id: "d1", title: "Bright 3 bedroom near Yaya Centre", area: "Kilimani", lat: -1.2905, lng: 36.7872, house: "3br_plus", furnished: true, total_rent: 78000, split: "by_room", gender_pref: "any", available_from: "Next month",
    rules: { no_smoking: true, guests_ok: true, cleaning_rota: true }, about: "Two of us live here already. The master room has its own bathroom, so it costs more. Shared kitchen, balcony and a cleaning rota on Sundays.",
    rooms: [room("Master room", null, 4.2, 4.0, 1.5), room("Room 2", "Wanjiru", 3.4, 3.2), room("Room 3", "Brian", 3.2, 3.0)] },
  { id: "d2", title: "Quiet 2 bedroom close to Strathmore", area: "Madaraka", lat: -1.3075, lng: 36.8102, house: "2br", furnished: false, total_rent: 38000, split: "equal", gender_pref: "women", available_from: "1 January",
    rules: { no_smoking: true, quiet_hours: true }, about: "Looking for a woman to share with. Ten minutes on foot to campus. Quiet hours after 10pm.",
    rooms: [room("Room A", "Achieng", 3.6, 3.4), room("Room B", null, 3.4, 3.2)] },
  { id: "d3", title: "Sunny 2 bedroom in Westlands", area: "Westlands", lat: -1.2673, lng: 36.8112, house: "2br", furnished: true, total_rent: 65000, split: "equal", gender_pref: "any", available_from: "Now",
    rules: { guests_ok: true, pets_ok: true }, about: "Furnished, with fast Wi-Fi and a secure parking spot. Pets are welcome.",
    rooms: [room("Room A", "Kevin", 3.8, 3.5), room("Room B", null, 3.6, 3.4)] },
  { id: "d4", title: "Budget room near Kenyatta University", area: "Kahawa Sukari", lat: -1.1840, lng: 36.9290, house: "3br_plus", furnished: false, total_rent: 36000, split: "equal", gender_pref: "any", available_from: "Now",
    rules: { no_smoking: true, shared_cooking: true }, about: "Four students share this house and we cook together on weekends. One room is free.",
    rooms: [room("Room 1", "Faith", 3.0, 3.0), room("Room 2", "Otieno", 3.0, 3.0), room("Room 3", "Mercy", 3.0, 3.0), room("Room 4", null, 3.0, 3.0)] },
  { id: "d5", title: "Maisonette share in Lavington", area: "Lavington", lat: -1.2790, lng: 36.7690, house: "maisonette", furnished: true, total_rent: 90000, split: "by_room", gender_pref: "mixed", available_from: "Next month",
    rules: { guests_ok: true, pets_ok: true, cleaning_rota: true }, about: "A calm home with a small garden. A cleaner comes twice a week and is included in the rent.",
    rooms: [room("Large room", null, 4.4, 4.2, 1.4), room("Garden room", "Amina", 3.8, 3.6), room("Study room", "Sam", 3.0, 3.0, 0.8)] },
  { id: "d6", title: "Two bedroom in South B", area: "South B", lat: -1.3067, lng: 36.8348, house: "2br", furnished: false, total_rent: 30000, split: "equal", gender_pref: "men", available_from: "1 January",
    rules: { no_smoking: true }, about: "Near the Mombasa Road matatu stage. Looking for a working man to share with.",
    rooms: [room("Room A", "Dennis", 3.4, 3.2), room("Room B", null, 3.4, 3.0)] },
  { id: "d7", title: "Studio plus spare room in Roysambu", area: "Roysambu", lat: -1.2185, lng: 36.8856, house: "1br", furnished: true, total_rent: 28000, split: "percent", gender_pref: "any", available_from: "Now",
    rules: { no_smoking: true, no_alcohol: true }, about: "Five minutes from USIU. Furnished, with water and Wi-Fi included.",
    rooms: [{ ...room("Main room", "Lucy", 4.0, 3.6), percent: 60 }, { ...room("Small room", null, 2.8, 2.6), percent: 40 }] },
];

export const sharesOf = (l: DemoListing, method = l.split) => computeShares(l.total_rent, method, l.rooms);
export const demoPriceFrom = (l: DemoListing) => {
  const s = sharesOf(l);
  const open = s.filter((_, i) => !l.rooms[i].occupant);
  return Math.min(...(open.length ? open : s));
};

export function toResult(l: DemoListing): Result {
  const open = l.rooms.filter((r) => !r.occupant).length;
  return {
    id: l.id, owner_id: "demo", title: l.title, area: l.area, lat: l.lat, lng: l.lng, price_from: demoPriceFrom(l), total_rent: l.total_rent,
    people_total: l.rooms.length, spots_open: open, house: l.house, furnished: l.furnished, available_from: l.available_from, gender_pref: l.gender_pref,
    rules: l.rules, boosted: false, featured: false, created_at: "2026-01-01T00:00:00Z", cover_url: null, cover_blur: null, host_verified: l.id !== "d4", price_dropped: false, distance_km: null,
  };
}

/** Made-up people. First names only, like the real app. */
export type DemoPerson = {
  name: string; age: string; occupation: string; bio: string; verified: boolean; habits: string[];
  /** Only for people looking for a room. */
  seeker?: { budget: number; gender: "woman" | "man"; area: string; moveIn: string | null; habitFlags: Record<string, boolean> };
};

export const DEMO_PEOPLE: DemoPerson[] = [
  { name: "Wanjiru", age: "25–29", occupation: "Accountant", bio: "Early riser. I keep the kitchen tidy and like a quiet evening.", verified: true, habits: ["Non-smoker", "Early riser"] },
  { name: "Brian", age: "25–29", occupation: "Software tester", bio: "Works from home on Tuesdays and Thursdays. Plays football on weekends.", verified: true, habits: ["Non-smoker", "Night owl"] },
  { name: "Achieng", age: "22–24", occupation: "Postgraduate student", bio: "Studying at Strathmore. Mostly at the library, home by 8pm.", verified: true, habits: ["Non-smoker", "Quiet"] },
  { name: "Kevin", age: "30–34", occupation: "Photographer", bio: "Out on shoots a lot. Friendly and easy to live with.", verified: true, habits: ["Pets OK", "Night owl"] },
  { name: "Amina", age: "25–29", occupation: "Nurse", bio: "Works shifts, so I value a quiet home in the daytime.", verified: true, habits: ["Non-smoker", "Quiet"] },
  { name: "Sam", age: "30–34", occupation: "Teacher", bio: "Marks books at the study desk most evenings.", verified: true, habits: ["Non-smoker", "Quiet"] },
  { name: "Faith", age: "20–21", occupation: "Student", bio: "Second year at Kenyatta University. I like to cook for the house.", verified: false, habits: ["Non-smoker"] },
  { name: "Otieno", age: "22–24", occupation: "Student", bio: "Engineering student. Plays guitar, but never late at night.", verified: false, habits: ["Non-smoker"] },
  { name: "Mercy", age: "22–24", occupation: "Student", bio: "Studying nursing. Always up for a shared dinner.", verified: true, habits: ["Non-smoker"] },
  { name: "Dennis", age: "30–34", occupation: "Mechanic", bio: "Up early and out by 6:30am. Keeps to himself.", verified: true, habits: ["Early riser"] },
  { name: "Lucy", age: "25–29", occupation: "Graphic designer", bio: "Works from home. Plants everywhere.", verified: true, habits: ["Non-smoker", "Quiet"] },
  // People looking for a room
  { name: "Grace", age: "25–29", occupation: "Nurse", bio: "New job in Nairobi West. Looking for a calm place with women.", verified: true, habits: ["Non-smoker", "Quiet"], seeker: { budget: 25000, gender: "woman", area: "Madaraka", moveIn: null, habitFlags: { non_smoker: true, quiet: true } } },
  { name: "Hassan", age: "22–24", occupation: "Software developer", bio: "Moving for work. Works late, so night-owl friendly is a plus.", verified: true, habits: ["Non-smoker"], seeker: { budget: 40000, gender: "man", area: "Westlands", moveIn: null, habitFlags: { non_smoker: true } } },
  { name: "Njeri", age: "20–21", occupation: "Student", bio: "First year at USIU. Looking for something near campus.", verified: false, habits: ["Non-smoker", "Pets OK"], seeker: { budget: 15000, gender: "woman", area: "Roysambu", moveIn: null, habitFlags: { non_smoker: true, has_pets: true } } },
  { name: "Peter", age: "30–34", occupation: "Sales manager", bio: "Relocating from Mombasa. Happy to share with professionals.", verified: true, habits: ["Early riser"], seeker: { budget: 35000, gender: "man", area: "South B", moveIn: null, habitFlags: {} } },
  { name: "Zainab", age: "25–29", occupation: "Lawyer", bio: "Has a cat. Looking for a calm, well-kept home.", verified: true, habits: ["Non-smoker", "Pets OK", "Quiet"], seeker: { budget: 55000, gender: "woman", area: "Kilimani", moveIn: null, habitFlags: { non_smoker: true, has_pets: true, quiet: true } } },
];
export const personByName = (n: string) => DEMO_PEOPLE.find((p) => p.name === n);
export const DEMO_SEEKERS = DEMO_PEOPLE.filter((p) => p.seeker);
