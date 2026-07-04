-- ============================================================================
-- Scoring Engine
-- Runs server-side whenever a match's result is entered/changed, so points
-- can never be wrong due to a client bug and can't be bypassed.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- calculate_match_points()
-- Fires AFTER UPDATE on matches, only when home_score/away_score newly become
-- non-null (i.e. the admin just entered a result) OR are corrected later.
-- Recalculates every prediction for that match, then refreshes the
-- denormalized totals on profiles.
-- ----------------------------------------------------------------------------

create or replace function public.calculate_match_points()
returns trigger language plpgsql security definer as $$
declare
  rec record;
  pts integer;
  exact boolean;
  predicted_outcome text;
  actual_outcome text;
begin
  -- Only run once both scores are present (a result was entered or corrected)
  if new.home_score is null or new.away_score is null then
    return new;
  end if;

  -- Skip if scores are unchanged (avoid redundant recompute on unrelated updates)
  if old.home_score = new.home_score and old.away_score = new.away_score
     and old.status = new.status then
    return new;
  end if;

  actual_outcome := case
    when new.home_score > new.away_score then 'home'
    when new.home_score < new.away_score then 'away'
    else 'draw'
  end;

  for rec in
    select id, predicted_home_score, predicted_away_score, user_id
    from public.predictions
    where match_id = new.id
  loop
    predicted_outcome := case
      when rec.predicted_home_score > rec.predicted_away_score then 'home'
      when rec.predicted_home_score < rec.predicted_away_score then 'away'
      else 'draw'
    end;

    exact := (rec.predicted_home_score = new.home_score
              and rec.predicted_away_score = new.away_score);

    if exact then
      pts := 6;
    elsif predicted_outcome = actual_outcome then
      pts := 3;
    else
      pts := 0;
    end if;

    update public.predictions
      set points_awarded = pts,
          is_exact = exact
      where id = rec.id;
  end loop;

  -- Mark match completed (idempotent if already completed)
  if new.status <> 'completed' then
    update public.matches set status = 'completed' where id = new.id;
  end if;

  -- Refresh denormalized totals for every user who predicted this match
  update public.profiles p
  set total_points = coalesce((
        select sum(pr.points_awarded) from public.predictions pr
        where pr.user_id = p.id and pr.points_awarded is not null
      ), 0),
      exact_score_count = coalesce((
        select count(*) from public.predictions pr
        where pr.user_id = p.id and pr.is_exact
      ), 0)
  where p.id in (
    select distinct user_id from public.predictions where match_id = new.id
  );

  return new;
end;
$$;

create trigger trg_calculate_match_points
  after update on public.matches
  for each row
  execute function public.calculate_match_points();

-- ----------------------------------------------------------------------------
-- auto_lock_expired_matches()
-- Belt-and-suspenders: even if a cron job is late, any read/write touching a
-- match past kickoff flips it to 'locked' so the predictions API's row-level
-- security check (see policies file) cannot be raced.
-- ----------------------------------------------------------------------------

create or replace function public.auto_lock_expired_matches()
returns trigger language plpgsql as $$
begin
  if new.status = 'scheduled' and new.kickoff_at <= now() then
    new.status := 'locked';
  end if;
  return new;
end;
$$;

create trigger trg_auto_lock_on_write
  before insert or update on public.matches
  for each row
  execute function public.auto_lock_expired_matches();

-- ----------------------------------------------------------------------------
-- recalc_stage_points(stage)
-- Helper used by the rewards-finalization API route. Returns per-user totals
-- *for matches in that stage only*, plus the tiebreak metric: each user's
-- average gap (in seconds) between match kickoff and when they submitted
-- their prediction for that match, across the stage. Lower = earlier/more
-- consistently-ahead-of-kickoff predictions, which wins ties.
-- ----------------------------------------------------------------------------

create or replace function public.recalc_stage_points(p_stage tournament_stage)
returns table (
  user_id uuid,
  stage_points bigint,
  stage_exact_count bigint,
  avg_submission_offset_seconds numeric
) language sql stable as $$
  select
    pr.user_id,
    sum(pr.points_awarded) as stage_points,
    count(*) filter (where pr.is_exact) as stage_exact_count,
    avg(extract(epoch from (m.kickoff_at - pr.submitted_at))) as avg_submission_offset_seconds
  from public.predictions pr
  join public.matches m on m.id = pr.match_id
  where m.stage = p_stage
    and m.status = 'completed'
  group by pr.user_id
  order by stage_points desc, stage_exact_count desc, avg_submission_offset_seconds desc;
$$;

comment on function public.recalc_stage_points is 'avg_submission_offset_seconds: larger = submitted earlier relative to kickoff on average. ORDER BY puts the largest (earliest) first as the final tiebreak, matching ranking rule #3.';
