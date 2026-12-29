// Releasing a seller's share with an A2U (app-to-user) payment.
//
// Pi's A2U payments are testnet-only today. The app wallet's secret seed lives in
// PI_WALLET_PRIVATE_SEED and never leaves the server. Every guard lives here:
// the amount comes from the order row, a paid order is never paid twice, and a
// payout only happens for an order the buyer confirmed (or one that timed out).
import { createRequire } from 'node:module';
import { readSetting } from './owner.js';

const require = createRequire(import.meta.url);
const FEE_PERCENT = 10;
const AUTO_RELEASE_DAYS = 7;

export function payoutConfigured() {
  return !!apiKey() && !!walletSeed();
}

function apiKey() {
  return (process.env.PI_SECRET_KEY || '').replace(/[^\x20-\x7E]/g, '').trim();
}

function walletSeed() {
  return (process.env.PI_WALLET_PRIVATE_SEED || '').replace(/[^\x20-\x7E]/g, '').trim();
}

export function autoReleaseDays() {
  return AUTO_RELEASE_DAYS;
}

// Seller share, in Pi, from the stored row: never from the browser.
export function sellerShare(order) {
  const gross = Number(order && order.amount);
  if (!Number.isFinite(gross) || gross <= 0) return null;
  const share = gross * (1 - FEE_PERCENT / 100);
  return Math.round(share * 1e7) / 1e7;
}

export function paidStates() {
  return ['paid', 'paid_held', 'delivered', 'released'];
}

export async function payoutRecord(env, paymentId) {
  const raw = await readSetting(env, `payout:${paymentId}`);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return { raw }; }
}

async function savePayoutRecord(env, paymentId, record) {
  await fetch(`${env.url}/rest/v1/${env.P}app_settings`, {
    method: 'POST',
    headers: {
      apikey: env.key,
      Authorization: `Bearer ${env.key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({ key: `payout:${paymentId}`, value: JSON.stringify(record) }),
  }).catch(() => null);
}

async function setStatus(env, orderId, status, extra) {
  const body = Object.assign({ status }, extra || {});
  const r = await fetch(`${env.url}/rest/v1/${env.P}orders?id=eq.${Number(orderId)}`, {
    method: 'PATCH',
    headers: {
      apikey: env.key,
      Authorization: `Bearer ${env.key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(body),
  }).catch(() => null);
  return !!(r && r.ok);
}

// Pay one order's seller share. Safe to call twice: the second call finds the
// payout record and returns it untouched.
export async function releaseOrder(env, order, options) {
  const opts = options || {};
  if (!order || !order.id) return { ok: false, code: 'invalid_order' };
  if (!order.seller_uid) return { ok: false, code: 'no_seller' };

  const already = await payoutRecord(env, order.payment_id);
  if (already && already.identifier) return { ok: true, code: 'already_released', payout: already };

  const status = String(order.status || '');
  if (status !== 'delivered' && status !== 'paid_held') {
    return { ok: false, code: 'wrong_status', status };
  }
  if (status === 'paid_held' && !opts.autoRelease) {
    return { ok: false, code: 'awaiting_buyer' };
  }

  const amount = sellerShare(order);
  if (!amount || amount <= 0) return { ok: false, code: 'invalid_amount' };
  if (!payoutConfigured()) return { ok: false, code: 'wallet_not_configured' };

  try {
    const PiNetwork = require('pi-backend').default || require('pi-backend');
    const pi = new PiNetwork(apiKey(), walletSeed());
    const payment = await pi.createPayment({
      amount,
      memo: `Loka payout ${order.payment_id}`.slice(0, 28),
      metadata: { order_id: order.id, payment_id: order.payment_id, kind: 'seller_payout' },
      uid: order.seller_uid,
    });
    const txid = (payment && payment.transaction && payment.transaction.txid) || (payment && payment.txid) || null;
    const record = {
      identifier: (payment && payment.identifier) || null,
      txid,
      amount,
      seller_uid: order.seller_uid,
      order_id: order.id,
      payment_id: order.payment_id,
      at: new Date().toISOString(),
      auto: !!opts.autoRelease,
    };
    await savePayoutRecord(env, order.payment_id, record);
    await setStatus(env, order.id, 'released');
    return { ok: true, code: 'released', payout: record };
  } catch (err) {
    const detail = String((err && err.message) || err).slice(0, 200);
    return { ok: false, code: 'payout_failed', detail };
  }
}

export function dueForAutoRelease(order, now) {
  if (!order || order.status !== 'paid_held') return false;
  const created = Date.parse(order.created_at || '');
  if (!Number.isFinite(created)) return false;
  return (now || Date.now()) - created >= AUTO_RELEASE_DAYS * 24 * 3600 * 1000;
}
