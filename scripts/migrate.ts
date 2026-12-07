/**
 * Applies the SQL files in supabase/migrations, in order, and remembers which ones ran.
 * Needs SUPABASE_DB_URL (Supabase dashboard, Connect, Connection string, "Session pooler").
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

const url = process.env.SUPABASE_DB_URL;
if (!url) { console.error("Set SUPABASE_DB_URL in .env.local first (Supabase dashboard, Connect, Session pooler)."); process.exit(1); }

const dir = join(process.cwd(), "supabase", "migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

async function main() {
  const db = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await db.connect();
  await db.query("create table if not exists public.app_migrations (name text primary key, ran_at timestamptz not null default now())");
  const done = new Set((await db.query("select name from public.app_migrations")).rows.map((r) => r.name));

  for (const f of files) {
    if (done.has(f)) { console.log(`skip   ${f}`); continue; }
    try {
      await db.query("begin");
      await db.query(readFileSync(join(dir, f), "utf8"));
      await db.query("insert into public.app_migrations (name) values ($1)", [f]);
      await db.query("commit");
      console.log(`ran    ${f}`);
    } catch (e) {
      await db.query("rollback");
      console.error(`failed ${f}: ${(e as Error).message}`);
      await db.end();
      process.exitCode = 1;
      return;
    }
  }
  await db.end();
  console.log("Database is up to date.");
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
