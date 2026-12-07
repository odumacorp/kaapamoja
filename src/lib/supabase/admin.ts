import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Service-role client. Server only: bypasses Row Level Security. */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)!, {
    auth: { persistSession: false },
  });
}
