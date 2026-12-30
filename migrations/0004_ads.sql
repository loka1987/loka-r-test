-- Loka — classified ads ("sell anything"), as code.
--
-- Cash on delivery only: there is no payment row and no Pi payment anywhere in
-- this path. The price is what the buyer pays the seller at handover.
--
-- Run it the same way as the other migrations:
--   node scripts/migrate.mjs test_ > /tmp/testnet.sql
-- and paste the result into the Supabase SQL editor. Every statement is safe to
-- run twice.

-- The photos bucket follows the prefix, like the tables: test_ads / ads.
insert into storage.buckets (id, name, public)
values ('{{prefix}}ads', '{{prefix}}ads', true)
on conflict do nothing;

create table if not exists {{prefix}}ads (
  id            uuid primary key default gen_random_uuid(),
  seller_uid    text        not null,
  seller_name   text        not null check (char_length(seller_name) between 2 and 60),
  title         text        not null check (char_length(title) between 3 and 80),
  description   text        not null check (char_length(description) between 10 and 2000),
  country       text        not null check (char_length(country) between 2 and 60),
  city          text        not null check (char_length(city) between 2 and 60),
  price         numeric(14,2) not null check (price > 0),
  contact_type  text        not null check (contact_type in ('phone', 'whatsapp')),
  contact       text        not null check (contact ~ '^\+[1-9][0-9]{7,14}$'),
  photos        text[]      not null check (cardinality(photos) between 1 and 4),
  status        text        not null default 'active' check (status in ('active', 'sold', 'hidden')),
  report_count  integer     not null default 0 check (report_count >= 0),
  created_at    timestamptz not null default now(),
  sold_at       timestamptz,
  expires_at    timestamptz not null default now() + interval '30 days'
);

-- The feed reads active, unexpired ads newest first; that is the only hot query.
create index if not exists {{prefix}}ads_feed_idx
  on {{prefix}}ads (created_at desc) where status = 'active';
create index if not exists {{prefix}}ads_seller_idx
  on {{prefix}}ads (seller_uid, created_at desc);
create index if not exists {{prefix}}ads_contact_idx
  on {{prefix}}ads (contact);

-- One report per person per ad: the primary key is the pair, so a second report
-- from the same account is a 409 and cannot push an ad over the line.
create table if not exists {{prefix}}ad_reports (
  ad_id        uuid        not null references {{prefix}}ads (id) on delete cascade,
  reporter_uid text        not null,
  reason       text        check (char_length(reason) <= 300),
  created_at   timestamptz not null default now(),
  primary key (ad_id, reporter_uid)
);

create index if not exists {{prefix}}ad_reports_ad_idx on {{prefix}}ad_reports (ad_id);

alter table {{prefix}}ads enable row level security;
alter table {{prefix}}ad_reports enable row level security;

-- These tables are created after 0003 ran, so the service role grant that file
-- makes for the other tables has to be repeated here. Without it every read comes
-- back "permission denied for table".
grant select, insert, update, delete on {{prefix}}ads to service_role;
grant select, insert, update, delete on {{prefix}}ad_reports to service_role;

-- Three reports hide an ad until it is looked at. The count is kept on the ad so
-- the feed can show it without joining the reports table.
create or replace function {{prefix}}count_ad_report() returns trigger language plpgsql as $$
begin
  update {{prefix}}ads
     set report_count = report_count + 1,
         status = case when status = 'active' and report_count + 1 >= 3 then 'hidden' else status end
   where id = new.ad_id;
  return new;
end $$;

drop trigger if exists {{prefix}}ad_reports_count on {{prefix}}ad_reports;
create trigger {{prefix}}ad_reports_count after insert on {{prefix}}ad_reports
  for each row execute function {{prefix}}count_ad_report();
