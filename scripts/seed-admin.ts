/**
 * Creates the first admin account from ADMIN_EMAIL and ADMIN_PASSWORD.
 * Safe to run again: it updates the existing account instead of duplicating it.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!url || !key || !email || !password) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL and ADMIN_PASSWORD in .env.local first.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  let userId: string | undefined;
  const created = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) {
    const list = await supabase.auth.admin.listUsers({ perPage: 1000 });
    userId = list.data.users.find((u) => u.email?.toLowerCase() === email!.toLowerCase())?.id;
    if (!userId) throw created.error;
    await supabase.auth.admin.updateUserById(userId, { password });
  } else {
    userId = created.data.user.id;
  }
  const { error } = await supabase.from("profiles").upsert({ id: userId, role: "admin", first_name: "Admin", onboarded: true });
  if (error) throw error;
  console.log(`Admin ready: ${email}`);
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
