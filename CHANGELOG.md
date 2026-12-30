# Changelog

Every deploy is dated and named. The short sha is the commit that was live, and
the commit carries a git tag `deploy-YYYY-MM-DD-N` so any past deploy can be
checked out and rebuilt.

Newest first. One line per change, in the order they reached the site.

## 2026-12-30

### deploy-2026-12-30-1 — classified ads: "sell anything"
- `/ads`: any signed-in Pioneer posts an ad; cash on delivery only, and no Pi
  payment anywhere in the path.
- Fields: product name, description, country and city from a short list with
  "Other", a numeric price, seller name, and a phone or WhatsApp number that
  opens the dialler or WhatsApp on a phone.
- Photos are uploaded, not linked: the browser resizes to 1000px JPEG, the
  server checks the bytes and stores them in the `test_ads` bucket.
- "Sold" takes an ad down (the seller alone); "Report" flags one, and three
  reports hide it until it is looked at. Five ads a day per account.
- The code is Claude's, reviewed and fitted to this repo: the ops live in
  `lib/ads.js` and are answered by `/api/products/list`, so the deployment
  still runs twelve functions.
- Migration `0004_ads.sql` creates `test_ads`, `test_ad_reports` and the report
  trigger.

## 2026-12-29

### deploy-2026-12-29-8 — this commit — security policy, in the repo and in the app
- `SECURITY.md`: how to report a problem, what is in and out of scope, what we
  promise (a reply within 72 hours, no bounty we cannot fund, credit if wanted),
  and what the app already does to protect buyers.
- The same address and promise are now a "Security" section on `/legal`, in both
  languages, so a user does not have to find this repo.

### deploy-2026-12-29-7 — `94b34ed` — developer guide and sample.env
- `sample.env` with every variable the app reads, and `DEVELOPERS.md`: the two
  deployments, the prefix rule, the functions, the payment order of events, the
  build gate and the deploy steps.

### deploy-2026-12-29-6 — `a4ad203` — schema as migrations
- `migrations/0001_schema.sql`, `0002_rls.sql`, `0003_stats.sql`, plus
  `scripts/migrate.mjs` and a README that explain the `test_` prefix.
- Applied on testnet: RLS on for all eight `test_` tables, `anon` and
  `authenticated` revoked from every one of them.
- Testnet page views and the stats function now go through the prefix. Before
  this, testnet visits were written into the shared mainnet `visits` table.

### deploy-2026-12-29-5 — `57dfb70` — what is live, written down
- The build writes `build-info.json` (commit, ref, build time, test result), so
  `/build-info.json` answers "which commit is this?" without the dashboard.

### deploy-2026-12-29-4 — `fddf0cd` — the payment path has tests
- 14 tests over approve, complete, incomplete and a repeated call, with Pi and
  Supabase simulated in-process.
- `npm run build` runs them and Vercel runs that build, so a failing payment test
  stops the deploy.

### deploy-2026-12-29-3 — `07fa208` — back to a plain store
- Sellers are owner-only again on both networks.
- Orders go `pending → paid → delivered`. No `held`, no `released`, no 7-day
  window; the purchases page and the terms no longer mention paying a seller.
- `lib/payout.js` stays in the repo, unimported and unused.

### deploy-2026-12-29-2 — `14cbecb` — escrow, then switched off the same day
- Held the money until the buyer confirmed, with a 7-day release sweep. Built and
  deployed to testnet, then turned off at the owner's request: the store sells
  Loka's own products for now, so there is no seller to pay.

### deploy-2026-12-29-1 — `f1971df`, `be5b3ec` — the buyer's side
- `/purchases`: every order with its delivery text, the luck message that came
  with it, and the status.
- `/legal` with terms, privacy, refunds and a contact address.
- A drawn luck message is delivered with the order and is not redrawn.

### `f1ecf25`, `0fb5b46`, `32a594a`, `cfedf9d`, `c48a6bb`, `ebeb292`, `469f84a`, `8ea7ba5`, `36a47cb`, `9bff28f`, `b7d246a`, `5ab0273`, `0c9803c`, `d22b606`, `61e05b9`, `3df3f31`, `497b700`, `a6c65f9`, `0e6c072`
- Teal palette with gold accents (Pi's own colours are reserved, so the store
  moved off purple).
- Session remembered across reloads, only after the server checks it with Pi;
  the header username is readable on the dark bar.
- Payment amounts added in whole piasters: `0.01 + 0.06` is `0.07`, exactly.
- Testnet reads and writes its own tables everywhere: products, reviews, orders,
  tags, settings.
- One function per endpoint budget: the deployment stays at 12 functions.
- Admin and stats tokens are per deployment, not shared with mainnet.
- Per-language product image; the rating bar is labelled as the app's rating.

## 2026-12-28

### First deploy of the testnet store
- Static storefront with a Supabase catalogue, Pi sign-in and payments,
  `?sandbox=true` handling for the testnet, and a bilingual i18n layer with a
  build-time key checker.
- `validation-key.txt` served at `/.well-known/validation-key.txt`.
