/* Automated tests for the Pi payment path: approve, complete, incomplete and a
   repeated call. Pi and Supabase are simulated in-process, so the suite runs with
   no network, no keys and no database — and it runs on every build, which is what
   stops a broken payment path from being deployed.

   Run: npm test   (node --test tests/) */

import test from 'node:test';
import assert from 'node:assert/strict';

process.env.PI_SECRET_KEY = 'test-server-key';
process.env.SUPABASE_URL = 'https://sb.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role';
process.env.SUPABASE_TABLE_PREFIX = 'test_';

const PI = 'https://api.minepi.com/v2';
const USER = { uid: 'u1', username: 'kiro' };

/* ---------------------------------------------------------------- fake store */

function json(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function filtersOf(search) {
  const skip = new Set(['select', 'limit', 'order', 'on_conflict', 'offset']);
  const out = [];
  for (const [k, v] of search) if (!skip.has(k)) out.push([k, v]);
  return out;
}

function matches(row, filters) {
  return filters.every(([col, expr]) => {
    const value = String(row[col] == null ? '' : row[col]);
    if (expr.startsWith('eq.')) return value === expr.slice(3);
    if (expr.startsWith('neq.')) return value !== expr.slice(4);
    if (expr.startsWith('ilike.')) return value.toLowerCase() === expr.slice(6).toLowerCase();
    if (expr.startsWith('in.(')) {
      const list = expr.slice(4, -1).split(',').map((s) => s.replace(/^"|"$/g, ''));
      return list.includes(value);
    }
    return true;
  });
}

function makeDb() {
  return {
    products: [
      { id: 15, price: 0.01, status: 'active', category: 'digital', name: 'Sticker', seller_uid: 'loka', seller_name: 'Loka' },
      { id: 16, price: 0.06, status: 'active', category: 'digital', name: 'Wallpaper', seller_uid: 'loka', seller_name: 'Loka' },
      { id: 99, price: 1.5, status: 'hidden', category: 'digital', name: 'Hidden', seller_uid: 'loka', seller_name: 'Loka' },
    ],
    orders: [],
    app_settings: [],
    product_reviews: [],
    app_reviews: [],
    pi_logins: [],
    visits: [],
    tags: [],
  };
}

function install({ db, payments, user = USER }) {
  const calls = [];
  globalThis.fetch = async (rawUrl, init = {}) => {
    const url = new URL(String(rawUrl));
    const method = String(init.method || 'GET').toUpperCase();
    calls.push({ url: String(rawUrl), method });

    if (url.host === 'api.minepi.com') {
      const path = url.pathname;
      if (path === '/v2/me') {
        const auth = (init.headers && (init.headers.Authorization || init.headers.authorization)) || '';
        if (!/^Bearer\s+\S+/.test(auth)) return json({ message: 'unauthorized' }, 401);
        return json(user);
      }
      const m = /^\/v2\/payments\/([^/]+)(?:\/(approve|complete|cancel))?$/.exec(path);
      if (!m) return json({ message: 'not found' }, 404);
      const [, id, action] = m;
      const payment = payments[id];
      if (!payment) return json({ message: 'payment not found' }, 404);
      if (!action) return json(payment);
      if (action === 'approve') {
        payment.status = { ...(payment.status || {}), developer_approved: true };
        return json(payment);
      }
      if (action === 'complete') {
        payment.status = { ...(payment.status || {}), developer_completed: true };
        return json(payment);
      }
      payment.status = { ...(payment.status || {}), cancelled: true };
      return json(payment);
    }

    const m = /^\/rest\/v1\/([a-z_]+)$/.exec(url.pathname);
    if (!m) return json({ message: 'not found' }, 404);
    const table = m[1].replace(/^test_/, '');
    const rows = db[table];
    if (!rows) return json({ message: `unknown table ${table}` }, 404);
    const filters = filtersOf(url.searchParams);
    const limit = Number(url.searchParams.get('limit') || 0);

    if (method === 'GET') {
      let out = rows.filter((row) => matches(row, filters));
      const order = url.searchParams.get('order');
      if (order && order.endsWith('.desc')) {
        const col = order.split('.')[0];
        out = out.slice().sort((a, b) => String(b[col] || '').localeCompare(String(a[col] || '')));
      }
      if (limit > 0) out = out.slice(0, limit);
      return json(out);
    }

    const prefer = String((init.headers && init.headers.Prefer) || '');
    const body = init.body ? JSON.parse(init.body) : null;

    if (method === 'POST') {
      const incoming = Array.isArray(body) ? body : [body];
      const conflict = url.searchParams.get('on_conflict');
      const saved = [];
      for (const row of incoming) {
        let existing = null;
        if (conflict) {
          const keys = conflict.split(',');
          existing = rows.find((r) => keys.every((k) => String(r[k]) === String(row[k])));
        }
        if (existing) Object.assign(existing, row);
        else rows.push({ ...row });
        saved.push(existing || rows[rows.length - 1]);
      }
      return json(prefer.includes('representation') ? saved : null);
    }

    if (method === 'PATCH') {
      const hit = rows.filter((row) => matches(row, filters));
      for (const row of hit) Object.assign(row, body);
      return json(prefer.includes('representation') ? hit : null);
    }

    return json({ message: 'unsupported' }, 405);
  };
  return calls;
}

/* ------------------------------------------------------------- fake req/res */

async function call(handler, { method = 'POST', body = {}, token = 'user-token', headers = {} } = {}) {
  const req = {
    method,
    body,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    query: {},
  };
  const out = { status: 200, body: null };
  const res = {
    status(code) { out.status = code; return res; },
    json(payload) { out.body = payload; return res; },
    end() { return res; },
    setHeader() {},
  };
  await handler(req, res);
  return out;
}

function paymentFixture(over = {}) {
  return {
    identifier: 'pay_1',
    user_uid: USER.uid,
    amount: 0.07,
    memo: 'loka order',
    metadata: { products: [{ id: 15, qty: 1 }, { id: 16, qty: 1 }] },
    transaction: { txid: 'tx_1' },
    status: { developer_approved: true, developer_completed: false },
    ...over,
  };
}

async function loadHandlers() {
  const approve = await import('../api/pi/approve.js');
  const complete = await import('../api/pi/complete.js');
  const incomplete = await import('../api/pi/incomplete.js');
  return { approve: approve.default, complete: complete.default, incomplete: incomplete.default };
}

/* ------------------------------------------------------------------- approve */

test('approve: a correct payment is approved and the order is written as pending', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture() };
  const calls = install({ db, payments });
  const { approve } = await loadHandlers();

  const out = await call(approve, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 200);
  assert.deepEqual(out.body, { approved: true, pending_order: true });
  assert.equal(db.orders.length, 2, 'one order row per product');
  assert.deepEqual(db.orders.map((o) => o.status), ['pending', 'pending']);
  assert.equal(db.orders[0].total_amount, 0.07);
  assert.equal(db.orders[0].payment_id, 'pay_1');
  assert.ok(calls.some((c) => c.url.endsWith('/payments/pay_1/approve')));
});

test('approve: a wrong total is refused before anything is approved', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture({ amount: 0.06 }) };
  const calls = install({ db, payments });
  const { approve } = await loadHandlers();

  const out = await call(approve, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 409);
  assert.equal(out.body.code, 'amount_mismatch');
  assert.equal(db.orders.length, 0);
  assert.ok(!calls.some((c) => c.url.includes('/approve')), 'Pi approve must not be called');
});

test('approve: an unknown or hidden product is refused', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture({ amount: 1.5, metadata: { products: [{ id: 99, qty: 1 }] } }) };
  install({ db, payments });
  const { approve } = await loadHandlers();

  const out = await call(approve, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 409);
  assert.equal(out.body.code, 'unknown_products');
});

test('approve: somebody else\'s payment is refused', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture({ user_uid: 'someone-else' }) };
  install({ db, payments });
  const { approve } = await loadHandlers();

  const out = await call(approve, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 403);
  assert.equal(out.body.code, 'forbidden');
  assert.equal(db.orders.length, 0);
});

test('approve: no session token means 401', async () => {
  const db = makeDb();
  install({ db, payments: { pay_1: paymentFixture() } });
  const { approve } = await loadHandlers();

  const out = await call(approve, { body: { paymentId: 'pay_1' }, token: null });

  assert.equal(out.status, 401);
});

test('approve: a missing payment id means 400', async () => {
  const db = makeDb();
  install({ db, payments: {} });
  const { approve } = await loadHandlers();

  const out = await call(approve, { body: {} });

  assert.equal(out.status, 400);
  assert.equal(out.body.code, 'missing_payment_id');
});

/* ------------------------------------------------------------------ complete */

test('complete: the pending order becomes paid, with the txid', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture() };
  install({ db, payments });
  const { approve, complete } = await loadHandlers();

  await call(approve, { body: { paymentId: 'pay_1' } });
  const out = await call(complete, { body: { paymentId: 'pay_1', txid: 'tx_1' } });

  assert.equal(out.status, 200);
  assert.equal(out.body.completed, true);
  assert.equal(out.body.granted, true);
  assert.equal(out.body.amount, 0.07);
  assert.equal(db.orders.length, 2, 'one order row per product');
  assert.deepEqual(db.orders.map((o) => o.status), ['paid', 'paid']);
  assert.equal(db.orders[0].txid, 'tx_1');
});

test('complete: calling it twice grants once and keeps one order row', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture() };
  install({ db, payments });
  const { approve, complete } = await loadHandlers();

  await call(approve, { body: { paymentId: 'pay_1' } });
  const first = await call(complete, { body: { paymentId: 'pay_1', txid: 'tx_1' } });
  const second = await call(complete, { body: { paymentId: 'pay_1', txid: 'tx_1' } });

  assert.equal(first.body.granted, true);
  assert.equal(second.body.granted, true);
  assert.equal(db.orders.length, 2, 'a repeated call must not create more order rows');
  assert.deepEqual(db.orders.map((o) => o.status), ['paid', 'paid']);
});

test('complete: a wrong total grants nothing', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture({ amount: 0.05 }) };
  install({ db, payments });
  const { complete } = await loadHandlers();

  const out = await call(complete, { body: { paymentId: 'pay_1', txid: 'tx_1' } });

  assert.equal(out.status, 200);
  assert.equal(out.body.granted, false);
  assert.equal(out.body.reason, 'amount_mismatch');
  assert.equal(db.orders.length, 0);
});

test('complete: no txid means 400 and no call to Pi', async () => {
  const db = makeDb();
  const calls = install({ db, payments: { pay_1: paymentFixture() } });
  const { complete } = await loadHandlers();

  const out = await call(complete, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 400);
  assert.equal(out.body.code, 'missing_txid');
  assert.ok(!calls.some((c) => c.url.includes('/complete')));
});

/* ---------------------------------------------------------------- incomplete */

test('incomplete: a payment with a transaction is completed and granted', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture({ status: { developer_approved: true, developer_completed: false } }) };
  install({ db, payments });
  const { incomplete } = await loadHandlers();

  const out = await call(incomplete, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 200);
  assert.equal(out.body.action, 'completed');
  assert.equal(out.body.granted, true);
  assert.equal(db.orders.length, 2);
  assert.deepEqual(db.orders.map((o) => o.status), ['paid', 'paid']);
});

test('incomplete: a payment with no transaction is cancelled', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture({ transaction: null }) };
  install({ db, payments });
  const { incomplete } = await loadHandlers();

  const out = await call(incomplete, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 200);
  assert.equal(out.body.action, 'cancelled');
  assert.equal(db.orders.length, 0);
});

test('incomplete: an already finished payment is left alone', async () => {
  const db = makeDb();
  const payments = { pay_1: paymentFixture({ status: { developer_approved: true, developer_completed: true } }) };
  const calls = install({ db, payments });
  const { incomplete } = await loadHandlers();

  const out = await call(incomplete, { body: { paymentId: 'pay_1' } });

  assert.equal(out.status, 200);
  assert.equal(out.body.action, 'none');
  assert.ok(!calls.some((c) => c.url.includes('/complete') || c.url.includes('/cancel')));
});

/* --------------------------------------------------------------- method guard */

test('every payment endpoint refuses GET', async () => {
  const db = makeDb();
  install({ db, payments: { pay_1: paymentFixture() } });
  const { approve, complete, incomplete } = await loadHandlers();

  for (const handler of [approve, complete, incomplete]) {
    const out = await call(handler, { method: 'GET', body: {} });
    assert.equal(out.status, 405);
  }
});
