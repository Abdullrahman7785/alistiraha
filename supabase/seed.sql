-- ============================================================================
-- Seed data — sample teams and a handful of matches across stages, for local
-- development and demos. Safe to run multiple times (idempotent via
-- ON CONFLICT) against a fresh database.
-- ============================================================================

insert into public.teams (name, flag_emoji, country_code) values
  ('Spain', '🇪🇸', 'ES'),
  ('Brazil', '🇧🇷', 'BR'),
  ('Argentina', '🇦🇷', 'AR'),
  ('France', '🇫🇷', 'FR'),
  ('England', '🏴', 'GB'),
  ('Germany', '🇩🇪', 'DE'),
  ('Portugal', '🇵🇹', 'PT'),
  ('Netherlands', '🇳🇱', 'NL')
on conflict (name) do nothing;

-- A couple of sample group-stage matches, one already completed so the
-- scoring engine has something to demonstrate locally.
do $$
declare
  spain_id uuid; brazil_id uuid; argentina_id uuid; france_id uuid;
begin
  select id into spain_id from public.teams where name = 'Spain';
  select id into brazil_id from public.teams where name = 'Brazil';
  select id into argentina_id from public.teams where name = 'Argentina';
  select id into france_id from public.teams where name = 'France';

  insert into public.matches (stage, group_name, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
  values (
    'group', 'Group A', spain_id, brazil_id,
    now() - interval '2 days', 'completed', 2, 1
  );

  insert into public.matches (stage, group_name, home_team_id, away_team_id, kickoff_at, status)
  values (
    'group', 'Group B', argentina_id, france_id,
    now() + interval '3 days', 'scheduled'
  );
end $$;
