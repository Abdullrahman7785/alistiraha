-- ============================================================================
-- World Cup Prediction Platform — Initial Schema
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- ENUMS
-- ----------------------------------------------------------------------------

create type tournament_stage as enum (
  'group',
  'round_of_32',
  'round_of_16',
  'quarter_final',
  'semi_final',
  'final'
);

create type match_status as enum (
  'scheduled',   -- created, predictions open
  'locked',      -- kickoff reached, predictions closed
  'completed'    -- result entered, points calculated
);

create type app_role as enum ('user', 'admin');

-- ----------------------------------------------------------------------------
-- PROFILES
-- Extends auth.users (Supabase-managed). One row per registered user.
-- ----------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  mobile_number text not null,
  role app_role not null default 'user',
  total_points integer not null default 0,
  exact_score_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint mobile_number_format check (mobile_number ~ '^\+?[0-9]{7,15}$')
);

create unique index profiles_mobile_unique on public.profiles (mobile_number);

comment on table public.profiles is 'Extends auth.users with app-specific fields. total_points / exact_score_count are denormalized caches maintained by triggers for fast leaderboard reads.';

-- ----------------------------------------------------------------------------
-- TEAMS
-- ----------------------------------------------------------------------------

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  flag_emoji text,
  country_code text
);

-- ----------------------------------------------------------------------------
-- MATCHES
-- ----------------------------------------------------------------------------

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  stage tournament_stage not null,
  group_name text,                      -- e.g. 'Group A', null for knockout stages
  home_team_id uuid not null references public.teams(id),
  away_team_id uuid not null references public.teams(id),
  kickoff_at timestamptz not null,
  status match_status not null default 'scheduled',
  home_score integer,                   -- null until result entered
  away_score integer,
  result_entered_by uuid references public.profiles(id),
  result_entered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint different_teams check (home_team_id <> away_team_id),
  constraint scores_together check (
    (home_score is null and away_score is null) or
    (home_score is not null and away_score is not null)
  ),
  constraint non_negative_scores check (
    (home_score is null or home_score >= 0) and
    (away_score is null or away_score >= 0)
  )
);

create index matches_stage_idx on public.matches (stage);
create index matches_status_idx on public.matches (status);
create index matches_kickoff_idx on public.matches (kickoff_at);

-- ----------------------------------------------------------------------------
-- PREDICTIONS
-- One prediction per user per match. Locked once match status != 'scheduled'.
-- ----------------------------------------------------------------------------

create table public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  predicted_home_score integer not null,
  predicted_away_score integer not null,
  points_awarded integer,              -- null until match completed
  is_exact boolean not null default false,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint non_negative_prediction check (
    predicted_home_score >= 0 and predicted_away_score >= 0
  ),
  constraint one_prediction_per_user_match unique (user_id, match_id)
);

create index predictions_match_idx on public.predictions (match_id);
create index predictions_user_idx on public.predictions (user_id);

comment on column public.predictions.points_awarded is '6 = exact score, 3 = correct outcome (winner/draw), 0 = incorrect. Calculated by calculate_match_points() trigger when match.status becomes completed.';

-- ----------------------------------------------------------------------------
-- STAGE WINNERS (Rewards)
-- Permanent record, one row per stage once finalized by an admin.
-- ----------------------------------------------------------------------------

create table public.stage_winners (
  id uuid primary key default gen_random_uuid(),
  stage tournament_stage not null unique,
  user_id uuid not null references public.profiles(id),
  stage_points integer not null,
  stage_exact_count integer not null,
  avg_submission_offset_seconds numeric,  -- tiebreak metric, see ranking doc
  finalized_by uuid references public.profiles(id),
  finalized_at timestamptz not null default now()
);

comment on table public.stage_winners is 'Permanent, append-only record of the single winner per tournament stage. Once written, a stage''s row is not expected to change — re-finalizing requires explicit admin action (delete + reinsert), not an update path in the app.';

-- ----------------------------------------------------------------------------
-- updated_at maintenance
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger matches_set_updated_at before update on public.matches
  for each row execute function public.set_updated_at();

create trigger predictions_set_updated_at before update on public.predictions
  for each row execute function public.set_updated_at();
