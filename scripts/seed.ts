/**
 * Fills the database with demo data around Nairobi and Kiambu so every screen has something to show.
 * Every row is flagged is_seed = true. Remove it all with `npm run seed:wipe`.
 * Run again safely: it wipes the previous demo data first.
 */
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first."); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });

// Deterministic random so reruns look the same.
let s = 42;
const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const between = (a: number, b: number) => a + rnd() * (b - a);
const step = (n: number, to: number) => Math.round(n / to) * to;

const AREAS = [
  { name: "Kilimani", lat: -1.2921, lng: 36.7872, lo: 12000, hi: 20000, spread: 0.008 },
  { name: "Westlands", lat: -1.2676, lng: 36.8108, lo: 15000, hi: 25000, spread: 0.008 },
  { name: "Kileleshwa", lat: -1.2803, lng: 36.7826, lo: 14000, hi: 22000, spread: 0.007 },
  { name: "South B", lat: -1.3092, lng: 36.8366, lo: 8000, hi: 13000, spread: 0.008 },
  { name: "Rongai", lat: -1.3961, lng: 36.7603, lo: 5000, hi: 9000, spread: 0.015 },
  { name: "Kahawa Wendani", lat: -1.1823, lng: 36.9307, lo: 4000, hi: 8000, spread: 0.01 },
  { name: "Juja", lat: -1.1019, lng: 37.0144, lo: 3500, hi: 6500, spread: 0.012 },
  { name: "Ruaka", lat: -1.2064, lng: 36.7736, lo: 8000, hi: 14000, spread: 0.009 },
  { name: "Syokimau", lat: -1.3548, lng: 36.9446, lo: 6000, hi: 11000, spread: 0.012 },
  { name: "Ngong Road", lat: -1.3004, lng: 36.779, lo: 9000, hi: 15000, spread: 0.009 },
] as const;

const FIRST = ["Wanjiru", "Brian", "Achieng", "Kevin", "Faith", "Otieno", "Mercy", "Kamau", "Njeri", "Hassan", "Amina", "Peter", "Grace", "Mwangi", "Lucy", "Daniel", "Naomi", "Samuel", "Joy", "Ibrahim", "Esther", "Kipchoge", "Wambui", "Collins", "Zawadi", "Felix", "Akinyi", "Dennis", "Cynthia", "Abdi"];
const JOBS = ["Software developer", "Nurse", "Accountant", "Teacher", "Graphic designer", "Marketing officer", "Engineer", "Bank teller", "Journalist", "Pharmacist", "Logistics officer"];
const CAMPUS = ["JKUAT", "Kenyatta University", "University of Nairobi", "Strathmore University", "USIU-Africa"];
const AGES = ["18-24", "25-30", "31-40"];
const HABITS = ["non_smoker", "early_riser", "night_owl", "tidy", "cooks", "quiet", "has_pets"];
const TITLES = ["Sunny room near the main road", "Quiet home, friendly housemates", "Bright shared flat", "Spacious room with balcony", "Room in a tidy shared house", "Cosy place near the stage", "Shared flat close to shops", "Secure estate, easy commute"];

const randHabits = () => Object.fromEntries(HABITS.filter(() => rnd() > 0.55).map((h) => [h, true]));
const fuzz = (v: number, spread: number) => v + (rnd() - 0.5) * 2 * spread;

type Photo = { url: string; hash: string };
async function loadPhotos(): Promise<Photo[]> {
  const titles = [
    "File:Modern bedroom design in a stylish hotel room featuring geometric patterns and soft linens.jpg",
    "File:Sauna room next to a bedroom in a modern apartment.jpg",
    "File:Artistic Photo of Kenyan Apartments.jpg",
    "File:Living room in apartment of Condomínio do Edifício Zaher, Le Blond, Rio de Janeiro, Brazil.jpg",
    "File:Modern living room with stylish furniture and a view of the outdoors in a cozy apartment setting.jpg",
    "File:Sunny Room in old Apartment.jpg",
    "File:The living room that needs houseplants.jpg",
  ];
  const q = new URLSearchParams({ action: "query", titles: titles.join("|"), prop: "imageinfo", iiprop: "url", iiurlwidth: "1200", format: "json" });
  try {
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${q}`, { headers: { "User-Agent": "KaaPamojaSeed/1.0" } });
    const j = await r.json();
    return Object.values<{ imageinfo?: { thumburl: string }[] }>(j.query.pages).filter((p) => p.imageinfo).map((p, i) => ({ url: p.imageinfo![0].thumburl, hash: `seed-${i}` }));
  } catch {
    console.warn("Could not reach Wikimedia Commons; listings will have no photos.");
    return [];
  }
}

async function makeUser(email: string, profile: Record<string, unknown>) {
  const { data, error } = await db.auth.admin.createUser({ email, password: randomUUID(), email_confirm: true });
  if (error || !data.user) throw error ?? new Error("user create failed");
  const { error: pe } = await db.from("profiles").update({ ...profile, onboarded: true, is_seed: true }).eq("id", data.user.id);
  if (pe) throw pe;
  return data.user.id;
}

function buildRooms(people: number, open: number, split: string) {
  return Array.from({ length: people }, (_, i) => ({
    name: i === 0 && split === "by_room" ? "Master ensuite" : `Room ${i + 1}`,
    weight: i === 0 && split === "by_room" ? 1.4 : 1,
    percent: Math.floor(100 / people) + (i === 0 ? 100 - Math.floor(100 / people) * people : 0),
    fixed: 0,
    occupant: i >= people - open ? null : "Current housemate",
    w: 3.4, d: 3.2,
  }));
}

async function main() {
  console.log("Clearing previous demo data…");
  const w = await db.rpc("wipe_seed_data");
  if (w.error) throw w.error;
  // Accounts left behind by an interrupted run have no profile row, so remove them by address.
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const stale = data.users.filter((u) => u.email?.endsWith("@seed.kaapamoja.test"));
    for (const u of stale) await db.auth.admin.deleteUser(u.id);
    if (data.users.length < 200) break;
  }

  const photos = await loadPhotos();
  const mk = (n: number, prefix: string, extra: (i: number) => Record<string, unknown>) =>
    Promise.all(Array.from({ length: n }, (_, i) => makeUser(`${prefix}${i + 1}@seed.kaapamoja.test`, { first_name: FIRST[(i * 7 + prefix.length) % FIRST.length], ...extra(i) })));

  console.log("Creating people…");
  const landlords = await mk(5, "landlord", () => ({ role: "landlord", landlord_verified: true, phone_verified: true, bio: "Property manager with several blocks in Nairobi.", age_range: "31-40" }));
  const hosts = await mk(12, "host", () => ({ role: "host", active_mode: "host", phone_verified: rnd() > 0.3, id_verified: rnd() > 0.7, age_range: pick(AGES), occupation: pick(JOBS), habits: randHabits(), bio: "Easy-going, pay on time and keep shared spaces clean." }));
  const seekers = await mk(25, "seeker", (i) => {
    const a = AREAS[i % AREAS.length];
    const student = i % 4 === 0;
    return { role: "seeker", home_area: a.name, budget_max: step(between(a.lo, a.hi), 500), age_range: student ? "18-24" : pick(AGES), occupation: student ? null : pick(JOBS), campus: student ? pick(CAMPUS) : null, habits: randHabits(), phone_verified: rnd() > 0.4, bio: "Looking for a calm place and good people to share with." };
  });

  console.log("Creating listings…");
  const listingIds: string[] = [];
  for (let i = 0; i < 44; i++) {
    const a = AREAS[i % AREAS.length];
    const landlordUnit = i % 11 === 10;
    const owner = landlordUnit ? landlords[i % landlords.length] : hosts[i % hosts.length];
    const people = landlordUnit ? 1 : 2 + Math.floor(rnd() * 3);
    const open = landlordUnit ? 1 : 1 + Math.floor(rnd() * Math.min(2, people - 1));
    const per = step(between(a.lo, a.hi), 500);
    const split = pick(["equal", "equal", "by_room"] as const);
    const total = landlordUnit ? per * 2 : per * people;
    const house = landlordUnit ? pick(["bedsitter", "studio", "1br", "2br"] as const) : people > 3 ? "3br_plus" : people === 3 ? "3br_plus" : "2br";
    const id = randomUUID();
    const row = {
      id, owner_id: owner, type: landlordUnit ? "landlord_unit" : "shared_room", status: "published", is_seed: true,
      title: `${pick(TITLES)} in ${a.name}`.slice(0, 80),
      description: `A ${house.replace("_plus", "+")} in ${a.name}. Close to transport and shops. Message to arrange a viewing.`,
      area: a.name, location: `SRID=4326;POINT(${fuzz(a.lng, a.spread).toFixed(6)} ${fuzz(a.lat, a.spread).toFixed(6)})`,
      public_exact: false, house, furnished: rnd() > 0.5,
      available_from: new Date(Date.now() + Math.floor(rnd() * 40) * 864e5).toISOString().slice(0, 10),
      total_rent: total, deposit: total, utilities: { water: { included: true, amount: 0 }, electricity: { included: false, amount: step(between(800, 2000), 100) }, wifi: { included: rnd() > 0.5, amount: 1500 } },
      people_total: Math.max(people, 1), spots_open: open, split: landlordUnit ? "equal" : split, rooms: landlordUnit ? [] : buildRooms(people, open, split),
      rules: { no_smoking: rnd() > 0.4, pets_ok: rnd() > 0.7, guests_ok: rnd() > 0.3, quiet_hours: rnd() > 0.5, cleaning_rota: rnd() > 0.5 },
      gender_pref: pick(["any", "any", "any", "women", "men", "mixed"] as const), contact_pref: "everyone",
      amenities: landlordUnit ? ["parking", "water_tank", "cctv", "security"] : [],
      boosted_until: i % 7 === 0 ? new Date(Date.now() + 7 * 864e5).toISOString() : null, featured: i % 11 === 0,
    };
    const { error } = await db.from("listings").insert(row);
    if (error) throw error;
    listingIds.push(id);
    if (photos.length) {
      const n = 3 + Math.floor(rnd() * 3);
      const rows = Array.from({ length: n }, (_, k) => ({ listing_id: id, url: photos[(i + k * 2) % photos.length].url, image_hash: photos[(i + k * 2) % photos.length].hash, position: k, is_cover: k === 0, is_seed: true }));
      const { error: pe } = await db.from("listing_photos").insert(rows);
      if (pe) throw pe;
    }
  }

  // A few price drops, so "Price dropped" badges show up.
  for (const id of listingIds.slice(3, 9)) {
    const { data } = await db.from("listings").select("total_rent").eq("id", id).single();
    if (data) await db.from("listings").update({ total_rent: step(data.total_rent * 0.92, 500) }).eq("id", id);
  }

  console.log("Creating seeker posts…");
  const posts = seekers.map((uid, i) => {
    const a = AREAS[i % AREAS.length];
    return { user_id: uid, budget_max: step(between(a.lo, a.hi), 500), areas: [{ name: a.name, lat: +fuzz(a.lat, 0.004).toFixed(3), lng: +fuzz(a.lng, 0.004).toFixed(3) }], move_in: new Date(Date.now() + Math.floor(rnd() * 45) * 864e5).toISOString().slice(0, 10), habits: randHabits(), bio: "Looking for a room with friendly people. Can view this week.", is_seed: true };
  });
  const { error: spErr } = await db.from("seeker_posts").insert(posts);
  if (spErr) throw spErr;

  console.log("Creating sample chats…");
  const { data: owned } = await db.from("listings").select("id, owner_id").in("id", listingIds.slice(0, 6));
  const script = [
    ["Hi! Is the room still available?", "Yes it is. Would you like to come and see it?"],
    ["Hello, does the rent include water?", "Water is included. Electricity tokens are split between us."],
    ["Hi, I work in Westlands. Is the commute easy?", "Very. The matatu stage is five minutes away."],
    ["Is it okay if I have a friend stay over sometimes?", "Yes, just let us know in the group first."],
    ["Good evening. Can I view on Saturday?", "Saturday works. I will send you a viewing request."],
    ["Thanks for the info, I will think about it.", "No problem, message me anytime."],
  ];
  for (const [i, l] of (owned ?? []).entries()) {
    const seeker = seekers[i % seekers.length];
    if (seeker === l.owner_id) continue;
    const { data: conv, error: ce } = await db.from("conversations").insert({ listing_id: l.id, is_seed: true }).select("id").single();
    if (ce || !conv) throw ce;
    await db.from("conversation_members").insert([{ conversation_id: conv.id, user_id: seeker }, { conversation_id: conv.id, user_id: l.owner_id }]);
    const base = Date.now() - (i + 1) * 3 * 3600e3;
    const rows = [
      { sender_id: seeker, body: script[i][0], created_at: new Date(base).toISOString() },
      { sender_id: l.owner_id, body: script[i][1], created_at: new Date(base + 600e3).toISOString() },
    ].map((m) => ({ ...m, conversation_id: conv.id, kind: "text", is_seed: true }));
    const { error: me } = await db.from("messages").insert(rows);
    if (me) throw me;
    if (i === 4) {
      const { data: v } = await db.from("viewing_requests").insert({ listing_id: l.id, conversation_id: conv.id, requester_id: seeker, proposed_at: new Date(Date.now() + 3 * 864e5).toISOString(), is_seed: true }).select("id").single();
      if (v) await db.from("messages").insert({ conversation_id: conv.id, sender_id: seeker, kind: "viewing", body: v.id, is_seed: true, created_at: new Date(base + 1200e3).toISOString() });
    }
  }

  console.log(`Done: ${landlords.length} landlords, ${hosts.length} hosts, ${seekers.length} seekers, ${listingIds.length} listings.`);
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
