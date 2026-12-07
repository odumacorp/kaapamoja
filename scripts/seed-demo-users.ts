/**
 * Creates three sign-in accounts for trying the app: a room searcher, a host who advertises a room,
 * and a landlord. Run it after `npm run seed` so the host and landlord get listings to manage.
 * Safe to run again: it resets the password and keeps the same accounts.
 * Set DEMO_PASSWORD in .env.local to choose the password; otherwise a random one is printed.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first."); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const password = process.env.DEMO_PASSWORD || `Kaa-${randomBytes(5).toString("hex")}`;

const PEOPLE = [
  { email: "demo.searcher@seed.kaapamoja.test", label: "Searcher", profile: { role: "seeker", first_name: "Grace", age_range: "25-29", occupation: "Nurse", home_area: "Madaraka", budget_max: 25000, gender: "woman", habits: { non_smoker: true, quiet: true }, bio: "New job in Nairobi West. Looking for a calm place with good people to share with.", phone_verified: true } },
  { email: "demo.advertiser@seed.kaapamoja.test", label: "Advertiser (host)", profile: { role: "host", active_mode: "host", first_name: "Brian", age_range: "25-29", occupation: "Software tester", home_area: "Kilimani", habits: { non_smoker: true }, bio: "Easy-going. I pay on time and keep shared spaces clean.", phone_verified: true, id_verified: true } },
  { email: "demo.landlord@seed.kaapamoja.test", label: "Landlord", profile: { role: "landlord", first_name: "Wanjiku", age_range: "41-50", landlord_verified: true, phone_verified: true, bio: "I manage several small blocks in Nairobi.", } },
];

async function findUser(email: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
}

async function main() {
  const ids: Record<string, string> = {};
  for (const p of PEOPLE) {
    const existing = await findUser(p.email);
    let id: string;
    if (existing) {
      id = existing.id;
      const { error } = await db.auth.admin.updateUserById(id, { password, email_confirm: true });
      if (error) throw error;
    } else {
      const { data, error } = await db.auth.admin.createUser({ email: p.email, password, email_confirm: true });
      if (error || !data.user) throw error ?? new Error("could not create " + p.email);
      id = data.user.id;
    }
    const { error: pe } = await db.from("profiles").upsert({ id, ...p.profile, onboarded: true, is_seed: true });
    if (pe) throw pe;
    ids[p.label] = id;
  }

  // Give the host and landlord some listings to manage, taken from the demo data.
  const give = async (owner: string, type: "shared_room" | "landlord_unit", n: number) => {
    const { count } = await db.from("listings").select("id", { count: "exact", head: true }).eq("owner_id", owner);
    if ((count ?? 0) >= n) return;
    const { data } = await db.from("listings").select("id").eq("is_seed", true).eq("type", type).neq("owner_id", owner).limit(n - (count ?? 0));
    for (const l of data ?? []) await db.from("listings").update({ owner_id: owner }).eq("id", l.id);
  };
  await give(ids["Advertiser (host)"], "shared_room", 2);
  await give(ids["Landlord"], "landlord_unit", 3);

  console.log("\nDemo accounts (sign in at /app/sign-in with email and password):\n");
  for (const p of PEOPLE) console.log(`  ${p.label.padEnd(18)} ${p.email}`);
  console.log(`\n  Password for all three: ${password}\n`);
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
