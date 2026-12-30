# Migrations

The database schema lives here as SQL, so a new environment can be built from the
repo instead of from memory.

| File | What it does |
| --- | --- |
| `0001_schema.sql` | Tables, keys, checks, indexes |
| `0002_rls.sql` | Row level security on every table, no public policy, tokens locked down |
| `0003_stats.sql` | The `stats_summary` function behind `/api/stats?op=summary` |
| `0004_ads.sql` | Classified ads: `ads` and `ad_reports`, the photo bucket, the report trigger |

## The prefix

Every table name carries a prefix. Testnet runs on its own project (`loka-test`)
with `test_`, mainnet on `loka` with no prefix:

| Environment | Prefix | Example table |
| --- | --- | --- |
| Testnet (`loka-r-test.vercel.app`) | `test_` | `test_orders` |
| Mainnet (`loka.vercel.app`) | *(empty)* | `orders` |

Never run a migration by hand-editing the files. Fill in the prefix:

```bash
node scripts/migrate.mjs test_ > /tmp/testnet.sql   # testnet
node scripts/migrate.mjs ''      > /tmp/mainnet.sql  # mainnet
```

Then paste the file into the Supabase SQL editor and run it. Every statement is
idempotent, so running the same file twice is harmless.

## Rules

- **Mainnet migrations are not run until the owner says so.** The repo can hold
  the SQL; the mainnet database is changed only on his word.
- RLS is on for every table and there is no policy for `anon` or `authenticated`.
  All access goes through the serverless functions with the service role key,
  which bypasses RLS. Do not add a public policy "just for the frontend".
- `app_settings` holds `admin_token`, `stats_token` and the delivery texts. It is
  server-only, and the anon role has no grant on it.
