# Running Loka

Loka is a store that sells digital products for Pi: a static site plus a handful
of Vercel functions, with Supabase as the database. There is no framework and no
bundler; the pages are plain HTML with one shared translation layer (`i18n.js`).

## Two deployments, two databases

Since 2026-12-29 testnet has its own Supabase project (`loka-test`), so a bug in
one deployment cannot read or change the other's data. The prefix stays anyway:
it is what the code and the migrations are written against, and it keeps the two
schemas identical in shape.

| | Testnet | Mainnet |
| --- | --- | --- |
| Repo | `loka1987/loka-r-test` | `loka1987/loka-r-mainnet` |
| URL | `loka-r-test.vercel.app` | the live store |
| Supabase project | `loka-test` (its own) | `loka` |
| `SUPABASE_TABLE_PREFIX` | `test_` | *(empty)* |
| `PI_NETWORK` | `testnet` | `mainnet` |
| `config.js` → `LOKA_NETWORK` | `"testnet"` | `"mainnet"` |

The prefix is not decoration. The code, the migrations and the tables are all
written with it, and while the two deployments lived in one project a query
without it silently read production tables. Every table access still goes through
`tableName()` / `SUPABASE_TABLE_PREFIX`, and the product ids differ between the
two environments.

**Mainnet is frozen unless the owner says otherwise.** Do not push to the mainnet
repo, deploy it, or run mainnet migrations on your own initiative.

## Environment variables

Copy `sample.env` and fill it in. Set the same values in the Vercel project
(Settings → Environment Variables) for Production and Preview.

| Variable | Where it comes from |
| --- | --- |
| `SUPABASE_URL` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page. Server only, never in the browser |
| `SUPABASE_ANON_KEY` | Same page. Only used if the service key is missing |
| `SUPABASE_TABLE_PREFIX` | `test_` on testnet, empty on mainnet |
| `PI_SECRET_KEY` | Pi Developer Portal → the app's Server API Key |
| `PI_NETWORK` | `testnet` or `mainnet`, drives the banner and `/api/stats?op=network` |
| `SUPABASE_STORAGE_BUCKET` | `products_test` on testnet, `products` on mainnet |
| `OWNER_USERNAMES` | Comma-separated Pi usernames allowed to list products and open `/orders` |

`PI_WALLET_PRIVATE_SEED` is read only by `lib/payout.js`, which nothing imports:
the seller payout path is switched off. Leave it unset.

## The functions

Vercel's Hobby plan allows 12 functions, so new endpoints are added as an `op=` on
an existing one rather than as a new file.

| Function | Ops |
| --- | --- |
| `/api/products/list` | products, `?op=owner`, `?op=orders`, `?op=myorders`, `?op=confirm` |
| `/api/products/get` | one product, with the buyer's delivery text |
| `/api/products/create` | list a product (owner only) |
| `/api/products/hide` | hide a product (owner only) |
| `/api/products/reviews/create` | a buyer's review |
| `/api/reviews/*` | app-level reviews |
| `/api/pi/approve` · `/complete` · `/incomplete` | the payment path |
| `/api/stats` | `?op=hit`, `?op=login`, `?op=summary`, `?op=session`, `?op=network` |

## Order of events in a payment

1. The browser calls the Pi SDK with the cart; Pi returns a payment id.
2. `POST /api/pi/approve` reads the payment from Pi, checks the caller with
   `GET /v2/me`, re-prices the cart from the database (never from the browser),
   refuses a mismatch, then approves and writes the order rows as `pending`.
3. `POST /api/pi/complete` completes the payment with Pi and flips those rows to
   `paid`, with the txid. Calling it twice is safe: it updates, never duplicates.
4. `POST /api/pi/incomplete` resolves a payment the SDK reports as unfinished:
   completes it if a transaction exists, cancels it otherwise.
5. The buyer can mark the order `delivered` from `/purchases`. No money moves.

## Tests and the deploy gate

```bash
npm test        # 14 tests over the payment path, Pi and Supabase simulated
npm run build   # i18n check → tests → build-info.json
```

`npm run build` is the Vercel build command, so **a failing payment test stops the
deploy**. The build also writes `build-info.json`, which is served at
`/build-info.json`: it names the commit that is live, when it was built, and that
the tests passed. That file is the fastest way to answer "what is deployed?".

## Database

The schema lives in `migrations/` and is applied through the Supabase SQL editor;
there is no connection string in this repo on purpose. See
`migrations/README.md` for the prefix rule and the exact commands.

## Deploying

1. `npm run build` locally and let it pass.
2. Commit, then push to `main` of the deployment's repo.
3. Vercel builds and publishes. Check `/build-info.json` on the deployment: the
   short commit there must be the one you pushed.
4. Add a dated line to `CHANGELOG.md` and tag the commit `deploy-YYYY-MM-DD-N`.
