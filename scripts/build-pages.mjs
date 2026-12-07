// Builds the static preview for GitHub Pages: the landing page, info pages and the demo.
// The app, admin and API need a server, so they are left out of this build.
// Output: .pages-build/out
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const root = process.cwd();
const dir = resolve(root, ".pages-build");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

const SKIP = ["app/app", "app/admin", "app/api", "app/icons", "app/manifest.ts", "app/sitemap.ts", "proxy.ts"];
cpSync(resolve(root, "src"), resolve(dir, "src"), {
  recursive: true,
  filter: (p) => !SKIP.some((s) => p.replace(/\\/g, "/").endsWith(`/src/${s}`)),
});
cpSync(resolve(root, "public"), resolve(dir, "public"), { recursive: true });
for (const f of ["package.json", "tsconfig.json", "next.config.ts", "postcss.config.mjs"]) if (existsSync(resolve(root, f))) cpSync(resolve(root, f), resolve(dir, f));
symlinkSync(resolve(root, "node_modules"), resolve(dir, "node_modules"), "dir");

const base = process.env.PAGES_BASE_PATH ?? "/kaapamoja";
const env = {
  ...process.env,
  PAGES_BUILD: "true",
  NEXT_PUBLIC_DEMO_ONLY: "true",
  NEXT_PUBLIC_BASE_PATH: base,
  NEXT_PUBLIC_SITE_URL: process.env.PAGES_SITE_URL ?? "https://odumacorp.github.io/kaapamoja",
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
};
const r = spawnSync("npx", ["next", "build"], { cwd: dir, env, stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);

// Next leaves the icon links without the sub-path and the manifest is not part of this build, so tidy the HTML.
const walk = (d) => readdirSync(d).flatMap((n) => { const f = resolve(d, n); return statSync(f).isDirectory() ? walk(f) : f.endsWith(".html") ? [f] : []; });
for (const f of walk(resolve(dir, "out"))) {
  const html = readFileSync(f, "utf8")
    .replace(/<link rel="manifest"[^>]*>/g, "")
    .replace(/(<link rel="(?:icon|apple-touch-icon)"[^>]*href=")\/(?!kaapamoja)/g, `$1${base}/`);
  writeFileSync(f, html);
}
console.log("Static preview ready in .pages-build/out");
