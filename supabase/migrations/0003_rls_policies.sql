-- ============================================================================
-- Row Level Security
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.matches enable row level security;
alter table public.predictions enable row level security;
alter table public.stage_winners enable row level security;

-- ----------------------------------------------------------------------------
-- Helper: is the current user an admin?
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- PROFILES
-- Everyone can read public leaderboard fields for everyone (name + points).
-- Users can only update their own row's non-privileged fields.
-- ----------------------------------------------------------------------------

create policy "profiles_select_all"
  on public.profiles for select
  using (true);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = 'user'); -- can't self-promote to admin

create policy "profiles_admin_update_any"
  on public.profiles for update
  using (public.is_admin());

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- TEAMS — public read, admin write
-- ----------------------------------------------------------------------------

create policy "teams_select_all"
  on public.teams for select using (true);

create policy "teams_admin_write"
  on public.teams for all
  using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- MATCHES — public read, admin write
-- ----------------------------------------------------------------------------

create policy "matches_select_all"
  on public.matches for select using (true);

create policy "matches_admin_write"
  on public.matches for all
  using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- PREDICTIONS — the sensitive one.
--
-- Rule: a user may always see their OWN predictions. They may see OTHER
-- users' predictions for a match only once that match is no longer
-- 'scheduled' (i.e. locked or completed) — this prevents copying someone
-- else's pick before kickoff. Admins can see everything.
-- ----------------------------------------------------------------------------

create policy "predictions_select_own"
  on public.predictions for select
  using (auth.uid() = user_id);

create policy "predictions_select_others_after_lock"
  on public.predictions for select
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and m.status <> 'scheduled'
    )
  );

create policy "predictions_admin_select_all"
  on public.predictions for select
  using (public.is_admin());

-- Insert: only your own prediction, and only while the match is still open.
--
-- IMPORTANT: this checks kickoff_at directly rather than trusting
-- matches.status = 'scheduled'. The status column is only flipped to
-- 'locked' by the auto_lock_expired_matches trigger, which fires on WRITE
-- to the matches row — not continuously. RLS is evaluated at query time on
-- every request, so relying on status alone would leave a window right at
-- kickoff where status still reads 'scheduled' (because nothing has written
-- to that match row yet) even though kickoff has technically passed. Wall
-- clock time is the source of truth here; status is only a denormalized
-- cache of it for fast UI filtering.
create policy "predictions_insert_own_while_open"
  on public.predictions for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.matches m
      where m.id = match_id
        and m.status = 'scheduled'
        and m.kickoff_at > now()
    )
  );

-- Update: only your own prediction, and only while still open (editing a pick
-- before kickoff is allowed; once locked, no further changes by the user).
-- Same kickoff_at safeguard as the insert policy above.
create policy "predictions_update_own_while_open"
  on public.predictions for update
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.matches m
      where m.id = match_id
        and m.status = 'scheduled'
        and m.kickoff_at > now()
    )
  );

create policy "predictions_admin_all"
  on public.predictions for all
  using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- STAGE_WINNERS — public read, admin write
-- ----------------------------------------------------------------------------

create policy "stage_winners_select_all"
  on public.stage_winners for select using (true);

create policy "stage_winners_admin_write"
  on public.stage_winners for all
  using (public.is_admin()) with check (public.is_admin());
