# Matchday Predictor — World Cup Prediction Platform

A Next.js + Supabase app for predicting World Cup match results and competing on a points-based leaderboard. See `TECHNICAL_SPEC.md` for the full design rationale, schema reference, and scoring logic.

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, RLS)

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project.
2. Once created, go to **Project Settings → API** and copy:
   - `Project URL`
   - `anon public` key
   - `service_role` key (keep this secret — server-only)

## 2. Run the database migrations

In the Supabase dashboard, go to **SQL Editor** and run each file in `supabase/migrations/` **in order**:

```
0001_init_schema.sql        -- tables, enums, constraints
0002_scoring_engine.sql      -- the points-calculation trigger
0003_rls_policies.sql        -- row-level security
0004_handle_new_user.sql     -- auto-creates a profile row on signup
0005_scheduled_lock_job.sql  -- optional: keeps match status fresh via pg_cron
```

`0005` requires the `pg_cron` extension. If it's unavailable on your plan, skip it — predictions are still correctly blocked at kickoff regardless (see the comment in `0003_rls_policies.sql` for why).

Then, optionally, run `supabase/seed.sql` to load sample teams and matches for local testing.

## 3. Configure environment variables

```bash
cp .env.local.example .env.local
```

Fill in the three values from step 1.

## 4. Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 5. Create your first admin

Registration always creates a `role = 'user'` profile (this is enforced by RLS — users can't self-promote). To make your own account an admin, run this once in the Supabase SQL Editor after registering:

```sql
update public.profiles set role = 'admin' where id = 'YOUR_USER_ID';
```

Find your user ID under **Authentication → Users** in the Supabase dashboard. After that, you can promote/demote other admins from the app's own **Admin → Users** screen.

## 6. Deploy

- **Frontend:** push to GitHub, import into [Vercel](https://vercel.com), add the same three env vars from `.env.local` in the Vercel project settings.
- **Backend:** nothing to deploy — Supabase is already hosted.

## Project structure

```
app/
  login/, register/, reset-password/   — auth pages
  dashboard/, predictions/,
  leaderboard/, rewards/                — user-facing pages
  admin/matches/, admin/results/,
  admin/users/, admin/rewards/          — admin panel
components/                             — shared UI (NavBar, MatchCard, etc.)
lib/
  supabase/                             — client/server/service Supabase clients
  scoring.ts                            — client-side scoring preview helpers
types/database.ts                       — TypeScript types mirroring the SQL schema
supabase/migrations/                    — run these against your Supabase project
supabase/seed.sql                       — sample data for local dev
TECHNICAL_SPEC.md                       — full design doc (stack, schema, scoring, timeline)
```

## A note on this build

This codebase was generated in a sandboxed environment with no network access, so dependencies could not be installed and `npm run build` could not be run here to verify a clean compile. Every file was hand-reviewed for import correctness, prop-type matching, and consistency with the SQL schema (foreign key names, unique constraints used in `onConflict`, etc.), but **run `npm run build` yourself after `npm install`** before deploying, and report back if anything doesn't compile — happy to fix it immediately.
