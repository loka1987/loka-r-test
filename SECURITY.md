# Security

## Reporting a vulnerability

Write to **lokaromany87@gmail.com** with `SECURITY` at the start of the subject.

Please include:

- what the problem is and where you found it (URL, endpoint, page);
- the steps that reproduce it;
- what an attacker could do with it;
- your name or handle if you want credit.

We aim to reply within 72 hours, and to tell you honestly whether we can fix it
and roughly when. There is no bug bounty: this is a small store, and we will not
promise money we have not set aside. We will credit you in the changelog if you
want that.

The same address and the same promise are on the store's `/legal` page, under
"Security", so a user who finds a problem does not have to look for this file.

## Please do not

- read, change or delete another person's orders or account data;
- run load tests, scanners or automated attacks against the live store;
- publish the problem before we have had a chance to fix it. We will agree a date
  with you rather than sit on it.

Testing with your own account, your own payments and testnet Pi is welcome.

## In scope

- `loka-r-test.vercel.app` (testnet) and the live store;
- the functions under `/api/`, especially the payment path
  (`/api/pi/approve`, `/complete`, `/incomplete`) and `/api/products/list`;
- the Supabase tables behind them, and anything that would let one person read
  or change another person's data;
- the Pi payment flow: a wrong amount accepted, a payment completed twice, an
  order granted without a payment.

## Out of scope

- The Pi Network, Pi Browser and the Pi SDK themselves — report those to Pi.
- Anything that needs the user's own device, browser extensions or stolen
  credentials.
- Missing headers or configuration that has no demonstrated effect.

## What the app already does

- The Supabase service role key exists only in the serverless functions. The
  browser never holds it, and never talks to the database directly.
- Row level security is on for every table, with no policy for `anon` or
  `authenticated`: a leaked public key reads nothing.
- Who the buyer is comes from `GET /v2/me` with their Pi access token, never from
  the request body.
- Prices come from the products table at approval and completion time, and the
  total is compared in whole piasters before anything is granted.
- A repeated completion updates the order rows instead of writing new ones.
- Admin and stats tokens are separate per deployment, and the stats page is
  closed unless the caller is on the allow list or holds the token.
- Orders are written as `pending` at approval, so a payment that never completes
  still leaves a trace.
