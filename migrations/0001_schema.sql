-- Loka — the store's schema, as code.
--
-- Every table name carries the {{prefix}} token. Testnet and mainnet share one
-- Supabase project, so testnet runs with the prefix `test_` and mainnet with an
-- empty prefix. Never hand-edit this file to apply it: run
--   node scripts/migrate.mjs test_ > /tmp/testnet.sql     (testnet)
--   node scripts/migrate.mjs ''      > /tmp/mainnet.sql    (mainnet)
-- and paste the result into the Supabase SQL editor.
--
-- Every statement is safe to run twice: tables are created only if missing and
-- constraints are added only when they do not already exist.

-- ---------------------------------------------------------------- products --
create table if not exists {{prefix}}products (
  id               bigserial primary key,
  seller_uid       text,
  seller_name      text,
  name             text        not null,
  name_ar          text,
  name_en          text,
  description      text,
  description_ar   text,
  description_en   text,
  details          text,
  details_ar       text,
  details_en       text,
  price            numeric(12,2) not null default 0,
  category         text        not null default 'digital',
  image_url        text,
  image_url_en     text,
  status           text        not null default 'active',
  created_at       timestamptz not null default now()
);

do $$ begin
  alter table {{prefix}}products
    add constraint {{prefix}}products_price_check check (price >= 0);
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table {{prefix}}products
    add constraint {{prefix}}products_status_check check (status in ('active', 'hidden'));
exception when duplicate_object or duplicate_table then null; end $$;

create index if not exists {{prefix}}products_status_idx on {{prefix}}products (status);
create index if not exists {{prefix}}products_seller_idx on {{prefix}}products (seller_uid);

-- ------------------------------------------------------------------ orders --
-- One row per product in the payment: a two-product payment writes two rows
-- that share a payment_id. That is why the uniqueness is on the pair.
create table if not exists {{prefix}}orders (
  id            bigserial primary key,
  payment_id    text        not null,
  txid          text,
  buyer_uid     text,
  buyer_name    text,
  product_id    bigint,
  seller_uid    text,
  seller_name   text,
  quantity      integer     not null default 1,
  amount        numeric(12,2),
  total_amount  numeric(12,2),
  memo          text,
  status        text        not null default 'pending',
  created_at    timestamptz not null default now()
);

do $$ begin
  alter table {{prefix}}orders
    add constraint {{prefix}}orders_status_check
    check (status in ('pending', 'paid', 'delivered'));
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table {{prefix}}orders
    add constraint {{prefix}}orders_quantity_check check (quantity >= 1);
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table {{prefix}}orders
    add constraint {{prefix}}orders_amount_check check (amount is null or amount >= 0);
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table {{prefix}}orders
    add constraint {{prefix}}orders_payment_product_key unique (payment_id, product_id);
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table {{prefix}}orders
    add constraint {{prefix}}orders_product_fk foreign key (product_id)
    references {{prefix}}products (id) on delete set null;
exception when duplicate_object or duplicate_table then null; end $$;

create index if not exists {{prefix}}orders_buyer_idx   on {{prefix}}orders (buyer_uid);
create index if not exists {{prefix}}orders_seller_idx  on {{prefix}}orders (seller_uid);
create index if not exists {{prefix}}orders_payment_idx on {{prefix}}orders (payment_id);
create index if not exists {{prefix}}orders_created_idx on {{prefix}}orders (created_at desc);

-- ------------------------------------------------------------ app_settings --
-- One key/value store: delivery:<product_id>, luck_messages, owner_username,
-- stats_username, stats_token, admin_token.
create table if not exists {{prefix}}app_settings (
  key   text primary key,
  value text
);

-- --------------------------------------------------------------- pi_logins --
create table if not exists {{prefix}}pi_logins (
  uid        text primary key,
  user_name  text,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);

-- ---------------------------------------------------------- product_reviews --
create table if not exists {{prefix}}product_reviews (
  id          bigserial primary key,
  product_id  bigint      not null,
  uid         text        not null,
  user_name   text,
  stars       integer     not null,
  comment     text,
  status      text        not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

do $$ begin
  alter table {{prefix}}product_reviews
    add constraint {{prefix}}product_reviews_stars_check check (stars between 1 and 5);
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table {{prefix}}product_reviews
    add constraint {{prefix}}product_reviews_product_uid_key unique (product_id, uid);
exception when duplicate_object or duplicate_table then null; end $$;

create index if not exists {{prefix}}product_reviews_product_idx
  on {{prefix}}product_reviews (product_id);

-- -------------------------------------------------------------- app_reviews --
create table if not exists {{prefix}}app_reviews (
  id          bigserial primary key,
  uid         text        not null,
  user_name   text,
  stars       integer     not null,
  comment     text,
  status      text        not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

do $$ begin
  alter table {{prefix}}app_reviews
    add constraint {{prefix}}app_reviews_stars_check check (stars between 1 and 5);
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table {{prefix}}app_reviews
    add constraint {{prefix}}app_reviews_uid_key unique (uid);
exception when duplicate_object or duplicate_table then null; end $$;

-- -------------------------------------------------------------------- tags --
create table if not exists {{prefix}}tags (
  slug     text primary key,
  value    text not null,
  name_ar  text,
  name_en  text,
  sort     integer not null default 0
);
