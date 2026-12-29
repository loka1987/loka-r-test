-- Loka — row level security.
--
-- The browser never talks to Supabase. Every read and write goes through a
-- Vercel function holding the service role key, and that key bypasses RLS.
-- So the correct posture for this store is: RLS on everywhere, and no policy
-- for anon or authenticated. If the anon key ever leaks, it reads nothing.
--
-- Run with the same prefix as 0001 (see migrations/README.md).

alter table {{prefix}}products        enable row level security;
alter table {{prefix}}orders          enable row level security;
alter table {{prefix}}app_settings    enable row level security;
alter table {{prefix}}pi_logins       enable row level security;
alter table {{prefix}}product_reviews enable row level security;
alter table {{prefix}}app_reviews     enable row level security;
alter table {{prefix}}tags            enable row level security;
alter table {{prefix}}visits          enable row level security;

-- Belt and braces: drop any policy that would open a table to the public keys.
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename like '{{prefix}}%'
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- app_settings holds the admin token, the stats token and the delivery texts.
-- Nothing outside the service role may read it, ever.
revoke all on {{prefix}}app_settings from anon, authenticated;

-- The functions reach the database with the service role key. On a project built
-- from these files by hand the tables belong to postgres, so the grants the
-- Supabase dashboard normally adds have to be made here — otherwise every query
-- comes back "permission denied for table ...".
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
