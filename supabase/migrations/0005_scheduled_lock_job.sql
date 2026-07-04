-- ============================================================================
-- Scheduled lock job
--
-- The RLS policies in 0003 check kickoff_at directly, so predictions are
-- correctly blocked at the right moment regardless of this job. This job
-- exists purely so the `status` column (used for UI filtering, e.g. "locked
-- & completed" section on the predictions page, and the
-- predictions_select_others_after_lock policy) doesn't visibly lag behind
-- reality for matches nobody has written to since kickoff.
--
-- Requires the pg_cron extension, available on all Supabase projects
-- (enable via Database -> Extensions in the dashboard, or run the line
-- below). If pg_cron isn't available on your plan, this is safe to skip —
-- correctness doesn't depend on it, only UI freshness does.
-- ============================================================================

create extension if not exists pg_cron;

create or replace function public.lock_due_matches()
returns void language sql as $$
  update public.matches
  set status = 'locked'
  where status = 'scheduled' and kickoff_at <= now();
$$;

select cron.schedule(
  'lock-due-matches',
  '* * * * *',  -- every minute
  $$ select public.lock_due_matches(); $$
);
