// Vercel Serverless Function — Mainnet
// Route: POST /api/pi/complete
// Env:
//   PI_SECRET_KEY (the Mainnet app's Server API Key from the Pi Developer Portal)
//   SUPABASE_URL (e.g. https://mrqjbgwxtwnlfrluoloz.supabase.co)
//   SUPABASE_SERVICE_ROLE_KEY (preferred, server-only — never put in frontend code)
//     — if it is not set, SUPABASE_ANON_KEY is used as a fallback.
// The only thing this function records is the order rows in public.orders.
//
// Per Pi docs (pi-sdk-docs/platform/Payments): Server-Side Completion needs the txid.
// The user is identified by GET /v2/me with the caller's access token — never by
// anything the browser sends (pi-sdk-docs/platform/SdkReference: the user object is
// "only for presentation logic", the backend must use /me as the source of truth).
// The amount is checked against the app's own product catalog before anything is granted.

import { verifyUser } from './approve.js';
import { luckIndexFor, isLuckCategory, luckPair, loadLuckMessages } from '../../lib/luck.js';

const PI_API_BASE = 'https://api.minepi.com/v2';

function storeEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

// Prices come from the products table, never from the browser.
async function loadCatalog(ids) {
  const env = storeEnv();
  if (!env || !ids.length) return null;
  const list = ids.map((id) => Number(id)).filter((n) => Number.isFinite(n)).join(',');
  if (!list) return null;
  const r = await fetch(`${env.url}/rest/v1/${tableName('products')}?select=id,price,seller_uid,seller_name,status,category,name&id=in.(${list})`, {
    headers: { apikey: env.key, Authorization: `Bearer ${env.key}` },
  });
  if (!r.ok) return null;
  const rows = await r.json();
  const map = {};
  for (const row of rows || []) {
    if (row.status === 'active') map[Number(row.id)] = row;
  }
  return map;
}

function serverKey() {
  return (process.env.PI_SECRET_KEY || '').replace(/[^\x20-\x7E]/g, '').trim();
}

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

/* The total is added up in whole piasters. Adding decimals first is what produced
   0.06999999999999999 for 0.01 + 0.06, and the payment service then refused the
   completion after the money had already moved. */
export async function expectedCents(metadata) {
  const items = metadata && Array.isArray(metadata.products) ? metadata.products : null;
  if (!items || !items.length) return null;
  const catalog = await loadCatalog(items.map((it) => it && it.id));
  if (!catalog) return null;
  let cents = 0;
  for (const item of items) {
    const id = Number(item && item.id);
    const qty = Number(item && item.qty ? item.qty : 1);
    const product = catalog[id];
    if (!product || !Number.isFinite(qty) || qty < 1) return null;
    cents += Math.round(Number(product.price) * 100) * qty;
  }
  return cents;
}

export async function expectedAmount(metadata) {
  const cents = await expectedCents(metadata);
  return cents === null ? null : cents / 100;
}

async function recordOrder({ payment, user, items, amount }) {
  const env = storeEnv();
  if (!env) return { skipped: true };
  const catalog = await loadCatalog(items.map((it) => it && it.id));
  const headers = {
    apikey: env.key,
    Authorization: `Bearer ${env.key}`,
    'Content-Type': 'application/json',
    Prefer: 'return=minimal,resolution=ignore-duplicates',
  };
  const rows = items.map((it) => {
    const id = Number(it && it.id);
    const qty = Number(it && it.qty ? it.qty : 1);
    const product = catalog ? catalog[id] : null;
    return {
      payment_id: payment.identifier,
      txid: (payment.transaction && payment.transaction.txid) || null,
      buyer_uid: user.uid,
      buyer_name: user.username || null,
      product_id: id,
      seller_uid: product ? product.seller_uid : null,
      seller_name: product ? product.seller_name : null,
      quantity: qty,
      amount: product ? Math.round(Number(product.price) * qty * 100) / 100 : null,
      total_amount: amount,
      memo: payment.memo || null,
      status: 'paid_held',
    };
  });
  if (!rows.length) return { skipped: true };

  /* The row was written as "pending" when the payment was approved. Completion
     turns that row paid; if there is no row yet, it is inserted paid. */
  const paidPatch = await fetch(
    `${env.url}/rest/v1/${tableName('orders')}?payment_id=eq.${encodeURIComponent(payment.identifier)}`,
    {
      method: 'PATCH',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify({ status: 'paid_held', txid: rows[0].txid, total_amount: amount }),
    }
  );
  const patched = paidPatch.ok ? await paidPatch.json().catch(() => []) : [];
  if (Array.isArray(patched) && patched.length) return { ok: true, updated: patched.length };

  const r = await fetch(`${env.url}/rest/v1/${tableName('orders')}`, { method: 'POST', headers, body: JSON.stringify(rows) });
  return { ok: r.ok, status: r.status };
}

// Every table this function touches goes through here, so a testnet deployment
// reads its own products and writes its own orders. The product ids differ between
// the two environments, so an unprefixed catalog lookup fails the amount check.
function tableName(name) {
  return `${process.env.SUPABASE_TABLE_PREFIX || ''}${name}`;
}

// Delivers the daily-luck message for a paid order. Idempotent per payment:
// the chosen index lives in the order row's memo as "luck:<index>", and the
// next draw skips whatever index was handed out last.
async function luckDelivery(env, payment, items) {
  const headers = { apikey: env.key, Authorization: `Bearer ${env.key}` };
  const ids = (items || []).map((it) => Number(it && it.id)).filter((n) => Number.isFinite(n));
  if (!ids.length) return null;
  const catalog = await loadCatalog(ids);
  const luckId = ids.find((id) => catalog && catalog[id] && isLuckCategory(catalog[id].category));
  if (!luckId) return null;
  const base = `${env.url}/rest/v1/${tableName('orders')}`;
  const ownRes = await fetch(`${base}?select=memo&payment_id=eq.${encodeURIComponent(payment.identifier)}&product_id=eq.${luckId}&limit=1`, { headers });
  const ownRows = ownRes.ok ? await ownRes.json().catch(() => []) : [];
  const messages = await loadLuckMessages(env, process.env.SUPABASE_TABLE_PREFIX || '');
  const own = /^luck:(\d+)$/.exec(String((ownRows[0] && ownRows[0].memo) || ''));
  if (own) {
    const i = Number(own[1]);
    const pair = luckPair(i, messages) || { ar: '', en: '' };
    return { index: i, ar: pair.ar, en: pair.en, repeat: true };
  }
  const lastRes = await fetch(`${base}?select=memo&product_id=eq.${luckId}&status=eq.paid&order=created_at.desc&limit=1`, { headers });
  const lastRows = lastRes.ok ? await lastRes.json().catch(() => []) : [];
  const last = /^luck:(\d+)$/.exec(String((lastRows[0] && lastRows[0].memo) || ''));
  const idx = luckIndexFor(payment.identifier, last ? Number(last[1]) : null);
  await fetch(`${base}?payment_id=eq.${encodeURIComponent(payment.identifier)}&product_id=eq.${luckId}`, {
    method: 'PATCH',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ memo: `luck:${idx}` }),
  }).catch(() => null);
  const pair = luckPair(idx, messages) || { ar: '', en: '' };
  return { index: idx, ar: pair.ar, en: pair.en, repeat: false };
}


// What the buyer gets for a normal product: the seller's delivery text
// (a link, a code or the content itself) kept in app_settings as "delivery:<id>".
async function itemDelivery(env, items) {
  const headers = { apikey: env.key, Authorization: `Bearer ${env.key}` };
  const ids = [...new Set((items || []).map((it) => Number(it && it.id)).filter((n) => Number.isFinite(n)))];
  if (!ids.length) return [];
  const catalog = await loadCatalog(ids);
  const out = [];
  for (const id of ids) {
    const product = catalog && catalog[id];
    if (!product) continue;
    if (isLuckCategory(product.category)) continue;
    let text = '';
    try {
      const r = await fetch(`${env.url}/rest/v1/${tableName('app_settings')}?select=value&key=eq.${encodeURIComponent('delivery:' + id)}&limit=1`, { headers });
      const rows = r.ok ? await r.json() : [];
      text = rows && rows[0] ? String(rows[0].value || '') : '';
    } catch (e) { text = ''; }
    out.push({ product_id: id, name: product.name || null, seller_name: product.seller_name || null, text });
  }
  return out;
}

export async function grantForPayment(payment, user) {
  const expected = await expectedAmount(payment && payment.metadata);
  const amount = Number(payment && payment.amount);
  const products = payment && payment.metadata && Array.isArray(payment.metadata.products)
    ? payment.metadata.products
    : [];

  if (expected === null) {
    return { granted: false, reason: 'unknown_products', amount, expected: null, products };
  }
  const wantCents = await expectedCents(payment && payment.metadata);
  const amountCents = Math.round(amount * 100);
  if (!Number.isFinite(amount) || wantCents === null || amountCents !== wantCents) {
    return { granted: false, reason: 'amount_mismatch', amount, expected, products };
  }

  const username = (user && user.username) || (user && user.uid) || null;
  const items = payment.metadata.products;
  const order = await recordOrder({ payment, user, items, amount }).catch((e) => ({ skipped: false, detail: e.message }));
  /* Money moved but the order was not written down: never report success. */
  if (order && order.ok === false) {
    return { granted: false, reason: 'order_write_failed', amount, expected, products };
  }
  const env = storeEnv();
  const luck = env ? await luckDelivery(env, payment, items).catch(() => null) : null;
  const delivery = env ? await itemDelivery(env, items).catch(() => []) : [];
  return { granted: true, amount, expected, products, username, order, luck, delivery };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ code: 'method_not_allowed' });
  }

  const KEY = serverKey();
  if (!KEY) {
    return res.status(500).json({ code: 'server_misconfigured' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const { paymentId, txid } = body;
  if (!paymentId || !txid) {
    return res.status(400).json({ code: 'missing_txid' });
  }

  const user = await verifyUser(bearerToken(req));
  if (!user) {
    return res.status(401).json({ code: 'unauthorized' });
  }

  try {
    const paymentRes = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Key ${KEY}` },
    });
    if (!paymentRes.ok) {
      const error = await paymentRes.json().catch(() => ({ message: 'Pi API error' }));
      return res.status(paymentRes.status).json({ code: 'pi_api_error' });
    }
    const before = await paymentRes.json();
    if (before && before.user_uid && before.user_uid !== user.uid) {
      return res.status(403).json({ code: 'forbidden' });
    }

    const response = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}/complete`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ txid }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Pi API error' }));
      return res.status(response.status).json({ code: 'pi_api_error' });
    }

    const data = await response.json().catch(() => ({}));
    const payment = data && data.identifier ? data : (data.payment || data);
    const result = await grantForPayment(payment, user);

    return res.status(200).json({
      completed: true,
      granted: result.granted,
      reason: result.reason || null,
      amount: result.amount,
      expected: result.expected,
      products: result.products,
      luck: result.luck || null,
      delivery: result.delivery || [],
      username: result.username || null,
      order: result.order || null,
    });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}
