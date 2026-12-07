# Kaa Pamoja

A product of [Oduma Corp](https://odumacorp.com).

Kaa Pamoja helps people in Kenya find roommates to share apartments, and helps landlords advertise vacant houses. It is a mobile-first web app that installs like an app (PWA), with a public landing page at `/`, the app at `/app` and the admin area at `/admin`.

## Quick start

```bash
cp .env.example .env.local     # then fill it in (see "Environment")
npm install
npm run dev
```

Open http://localhost:3000.

Without Supabase keys the landing page still renders (live sections stay hidden) and sign-in shows a setup note.

## Environment

Everything is listed in `.env.example`. The essentials:

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site (metadata, sitemap, share links) |
| `NEXT_PUBLIC_APP_URL` | `/app` by default. Set to e.g. `https://app.kaapamoja.co.ke` to move the app to a subdomain |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | From Supabase, Connect. The older name `NEXT_PUBLIC_SUPABASE_ANON_KEY` also works |
| `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) | Server only. Used by admin pages, payments and the seed scripts |
| `SUPABASE_DB_URL` | Only for `npm run migrate` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used once by `npm run seed:admin` |
| `MPESA_*` | Daraja credentials (see "M-Pesa") |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Push notifications (optional) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email notifications (optional) |
| `CRON_SECRET` | Protects the daily job |

## Branding

Product name, company name, links, support contact and colours live in one file: `src/config/brand.ts`. Change them there. The support email and company link can also be overridden from the admin Settings page.

## Supabase setup

1. Create a Supabase project and enable the **PostGIS** extension (Database, Extensions).
2. Apply the migrations: put the connection string (Connect, Session pooler) in `SUPABASE_DB_URL` and run `npm run migrate`. It runs `0001` to `0010` in order and skips ones already applied. Or paste each file into the SQL editor yourself.
3. Authentication, Providers: enable **Phone** (with an SMS provider) and **Email**. Add `http://localhost:3000/app/auth/callback` and your production address to the redirect URLs. Google is optional: enable it, then set `NEXT_PUBLIC_GOOGLE_AUTH=true`.
4. Fill in `.env.local`.

If you add a column to `profiles` later, grant it in a new migration (`grant select (new_column) on public.profiles to anon, authenticated;`). Reads of `profiles.phone` are blocked on purpose.

The migrations create the tables, Row Level Security policies, storage buckets (public listing photos and avatars, private verification documents and chat photos), search and dashboard functions, and add chat tables to the Realtime publication.

## Admin login

1. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local`.
2. Run `npm run seed:admin`. It creates the account, or updates it if it already exists.
3. Sign in at `/app/sign-in` with the email and password, then open `/admin`.

The admin area is not linked from the public site. Access is checked on the server for every admin page and action, and the database enforces it again through Row Level Security. Admins can add other admins or moderators, and give moderators only the areas they need (Admin, Team).

## Demo data

```bash
npm run seed         # 5 landlords, 12 hosts, 25 seekers, 44 listings, sample chats
npm run seed:wipe    # removes every demo row and demo account
```

Every demo row is flagged `is_seed = true`. `npm run seed:wipe` is the same as running `select wipe_seed_data();` in the SQL editor. Running `seed` again clears the previous demo data first. Demo accounts use `@seed.kaapamoja.test` addresses with random passwords, so nobody can sign in as them.

Demo listing photos are generic interiors from Wikimedia Commons (CC0, CC BY and CC BY-SA), fetched when you run the seed. They are not photos of the listed homes. Wipe the demo data before launch.

## M-Pesa (boosts)

Boosts are paid by M-Pesa STK Push through Safaricom Daraja.

- **Sandbox:** create an app at https://developer.safaricom.co.ke, then set `MPESA_ENV=sandbox`, `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY` and `MPESA_SHORTCODE` (174379 in the sandbox). Set `MPESA_CALLBACK_URL` to the public HTTPS address of `/api/mpesa/callback` (use a tunnel such as ngrok while developing) and `MPESA_CALLBACK_SECRET` to a long random string. The secret is added to the callback address so only Safaricom can confirm payments.
- **Local testing without a tunnel:** set `MPESA_SIMULATE=true`. No request goes to Safaricom, and the boost screen shows buttons to confirm or cancel the payment. This is switched off automatically when `MPESA_ENV=production`.
- **Live:** set `MPESA_ENV=production` with your live credentials.

Boost prices come from Admin, Settings and are always read on the server. If the callback is late, the app asks Safaricom for the result directly.

## Notifications

Chat uses Supabase Realtime. For push, run `npx web-push generate-vapid-keys` and set both VAPID variables. For unread-message emails (at most one every 30 minutes per chat), set `RESEND_API_KEY` and `EMAIL_FROM`. Both are optional.

## Daily job

`/api/cron/expire` expires listings past their end date, sends renewal reminders three days before, and sends saved-search alerts for rooms posted in the last day. `vercel.json` schedules it daily. On Vercel, set `CRON_SECRET` and the platform sends it as a Bearer token. Elsewhere, call the address with `Authorization: Bearer <CRON_SECRET>`.

## Deploying to Vercel

Import the repository, add the environment variables, and deploy. To move the app to a subdomain later, set `NEXT_PUBLIC_APP_URL` and point the subdomain at the same project.

## What is where

| Path | What |
| --- | --- |
| `src/app/page.tsx` | Landing page (statically rendered, refreshed every 10 minutes) |
| `src/app/app/…` | The app: map, listings, post wizard, chat, landlord tools |
| `src/app/admin/…` | Admin area |
| `src/app/api/…` | Payments, notifications, analytics, exports, daily job |
| `src/config/brand.ts` | Branding in one place |
| `src/i18n/` | English and Swahili text |
| `supabase/migrations/` | Database |
| `scripts/` | Seed, wipe and admin scripts |

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```

Lint reports a handful of warnings about reading browser-only values right after mount. These are deliberate: they keep server-rendered pages identical to the first client render.

## Credits

Map data © OpenStreetMap contributors. Nearby places come from the Overpass API. 3D building shapes come from OpenFreeMap. Icons by Lucide.
