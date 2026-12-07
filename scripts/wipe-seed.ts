/** Removes every demo row (is_seed = true), including the demo accounts. */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first."); process.exit(1); }

createClient(url, key, { auth: { persistSession: false } }).rpc("wipe_seed_data").then(({ error }) => {
  if (error) { console.error(error.message); process.exit(1); }
  console.log("Demo data removed.");
});
