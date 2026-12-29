-- Loka — the private counters.
--
-- /api/stats?op=summary calls this function with the start of the current day in
-- Cairo. Counting distinct browser ids per day keeps the number honest when one
-- person reloads ten times.
--
-- The name and the tables carry the prefix, so testnet counts its own visits and
-- mainnet counts its own. Returns `json` (not jsonb) because that is the shape
-- /api/stats and the stats page read.
--
-- Already applied to the testnet database (test_visits + test_stats_summary exist
-- and RLS is on); this file is the copy a fresh environment is built from.

create table if not exists {{prefix}}visits (
  id         bigserial primary key,
  visitor_id text not null,
  path       text not null default '/',
  created_at timestamptz not null default now()
);

create index if not exists {{prefix}}visits_created_idx on {{prefix}}visits (created_at desc);
create index if not exists {{prefix}}visits_visitor_idx on {{prefix}}visits (visitor_id);

create or replace function {{prefix}}stats_summary(day_start timestamptz)
returns json
language sql
stable
as $$
  select json_build_object(
    'today_visitors', (
      select count(distinct visitor_id) from {{prefix}}visits where created_at >= day_start
    ),
    'total_visitors', (
      select count(distinct visitor_id) from {{prefix}}visits
    ),
    'pi_users', (
      select count(*) from {{prefix}}pi_logins
    )
  );
$$;

revoke all on function {{prefix}}stats_summary(timestamptz) from anon, authenticated;
