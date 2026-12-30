// GET /api/products/list — public product list for the storefront, with ratings.
// Reads only active products; the service key never reaches the browser.
import { verifyUser } from '../pi/approve.js';
import { isOwner } from '../../lib/owner.js';
import { isLuckCategory, luckPair, loadLuckMessages } from '../../lib/luck.js';
/* Classified ads live in lib/ads.js and answer here, so the deployment keeps its
   twelve serverless functions. */
import { handleAds } from '../../lib/ads.js';

const FEE_PERCENT = 10; // the platform's share of every sale

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

function money(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

async function loadTags(url, key, P) {
  try {
    const r = await fetch(`${url}/rest/v1/${P}tags?select=slug,value,name_ar,name_en,sort&order=sort.asc`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!r.ok) return [];
    const rows = (await r.json()) || [];
    return rows.map((t) => ({
      slug: t.slug,
      value: t.value || t.slug,
      name_ar: t.name_ar,
      name_en: t.name_en,
      sort: Number(t.sort) || 0,
    }));
  } catch (error) {
    console.error('tags load:', error);
    return [];
  }
}

async function sellerOrders(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ code: 'method_not_allowed' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(503).json({ code: 'store_not_configured' });
  }

  const user = await verifyUser(bearerToken(req));
  if (!user) {
    return res.status(401).json({ code: 'unauthorized' });
  }

  const P = process.env.SUPABASE_TABLE_PREFIX || '';
  const headers = { apikey: key, Authorization: `Bearer ${key}` };

  try {
    const r = await fetch(
      `${url}/rest/v1/${P}orders?select=id,payment_id,product_id,buyer_name,quantity,amount,total_amount,status,created_at&seller_uid=eq.${encodeURIComponent(user.uid)}&order=created_at.desc&limit=200`,
      { headers }
    );
    if (!r.ok) {
      const detail = (await r.text().catch(() => '')).slice(0, 200);
      return res.status(502).json({ code: 'orders_unavailable', detail });
    }
    const rows = (await r.json()) || [];

    const ids = [...new Set(rows.map((o) => Number(o.product_id)).filter((n) => Number.isFinite(n)))];
    const names = {};
    if (ids.length) {
      const pr = await fetch(`${url}/rest/v1/${P}products?select=id,name,name_ar,name_en&id=in.(${ids.join(',')})`, { headers });
      if (pr.ok) {
        for (const p of (await pr.json()) || []) names[Number(p.id)] = { ar: p.name_ar || p.name || null, en: p.name_en || p.name || null, raw: p.name || null };
      }
    }

    /* Only a paid order is money. A pending one is listed, but it is not counted
       into the sales total, so the page never shows uncollected money as earned. */
    const PAID_STATUSES = new Set(['paid', 'paid_held', 'delivered', 'released']);
    let gross = 0;
    const orders = rows.map((o) => {
      const amount = money(o.amount != null ? o.amount : o.total_amount);
      if (PAID_STATUSES.has(String(o.status || ''))) gross += amount;
      return {
        id: o.id,
        payment_id: o.payment_id,
        product_id: Number(o.product_id),
        product_name: names[Number(o.product_id)] ? (names[Number(o.product_id)].raw || names[Number(o.product_id)].ar) : null,
        product_name_ar: names[Number(o.product_id)] ? names[Number(o.product_id)].ar : null,
        product_name_en: names[Number(o.product_id)] ? names[Number(o.product_id)].en : null,
        buyer: o.buyer_name || null,
        quantity: Number(o.quantity) || 1,
        amount,
        net: money(amount * (100 - FEE_PERCENT) / 100),
        status: o.status || null,
        created_at: o.created_at || null,
      };
    });

    const totalGross = money(gross);
    const fee = money(totalGross * FEE_PERCENT / 100);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      seller: user.username || null,
      fee_percent: FEE_PERCENT,
      totals: { count: orders.length, gross: totalGross, fee, net: money(totalGross - fee) },
      orders,
    });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}

// GET ?op=owner — is the caller allowed to list products?
async function whoAmI(req, res) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(503).json({ code: 'store_not_configured' });
  const user = await verifyUser(bearerToken(req));
  if (!user) return res.status(401).json({ code: 'unauthorized' });
  const env = { url, key, P: process.env.SUPABASE_TABLE_PREFIX || '' };
  const owner = await isOwner(env, user);
  return res.status(200).json({ owner, username: user.username || null });
}

// GET ?op=myorders — the buyer's own purchases, read from the database so a
// closed page or a return visit still shows them, delivery included.
async function myOrders(req, res) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(503).json({ code: 'store_not_configured' });
  const user = await verifyUser(bearerToken(req));
  if (!user) return res.status(401).json({ code: 'unauthorized' });
  const P = process.env.SUPABASE_TABLE_PREFIX || '';
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  try {
    const r = await fetch(
      `${url}/rest/v1/${P}orders?select=id,payment_id,product_id,quantity,amount,total_amount,status,created_at,memo&buyer_uid=eq.${encodeURIComponent(user.uid)}&order=created_at.desc&limit=200`,
      { headers }
    );
    if (!r.ok) return res.status(502).json({ code: 'store_unavailable' });
    const orders = (await r.json()) || [];
    const ids = [...new Set(orders.map((o) => Number(o.product_id)).filter((n) => Number.isFinite(n)))];

    let catalog = {};
    if (ids.length) {
      const pr = await fetch(
        `${url}/rest/v1/${P}products?select=id,name,name_ar,name_en,category&id=in.(${ids.join(',')})`,
        { headers }
      );
      if (pr.ok) for (const row of (await pr.json()) || []) catalog[Number(row.id)] = row;
    }

    const deliveryKeys = ids.map((id) => `delivery:${id}`);
    let deliveries = {};
    if (deliveryKeys.length) {
      const dr = await fetch(
        `${url}/rest/v1/${P}app_settings?select=key,value&key=in.(${deliveryKeys.map((k) => encodeURIComponent(k)).join(',')})`,
        { headers }
      );
      if (dr.ok) for (const row of (await dr.json()) || []) deliveries[String(row.key)] = String(row.value || '');
    }

    const hasLuck = ids.some((id) => catalog[id] && isLuckCategory(catalog[id].category));
    let luckMessages = null;
    if (hasLuck) luckMessages = await loadLuckMessages({ url, key }, P).catch(() => null);

    const out = orders.map((o) => {
      const p = catalog[Number(o.product_id)] || {};
      /* A luck message is drawn per payment and kept as "luck:<n>" on the order,
         so the buyer can see it again without a fresh draw. */
      let luck = null;
      const drawn = /^luck:(\d+)$/.exec(String(o.memo || ''));
      if (drawn && luckMessages) {
        const pair = luckPair(Number(drawn[1]), luckMessages);
        if (pair) luck = { ar: pair.ar || '', en: pair.en || '' };
      }
      return {
        id: o.id,
        payment_id: o.payment_id,
        product_id: o.product_id,
        name: p.name || null,
        name_ar: p.name_ar || null,
        name_en: p.name_en || null,
        category: p.category || null,
        quantity: o.quantity,
        amount: o.amount,
        total_amount: o.total_amount,
        status: o.status,
        created_at: o.created_at,
        delivery: deliveries[`delivery:${Number(o.product_id)}`] || '',
        luck,
      };
    });

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ orders: out });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}

// POST ?op=confirm — the buyer says the delivery arrived. It only marks the
// order delivered; no money moves.
async function confirmReceipt(req, res) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(503).json({ code: 'store_not_configured' });
  const user = await verifyUser(bearerToken(req));
  if (!user) return res.status(401).json({ code: 'unauthorized' });
  const P = process.env.SUPABASE_TABLE_PREFIX || '';
  const env = { url, key, P };
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const orderId = Number(body.order_id);
  if (!Number.isFinite(orderId) || orderId <= 0) return res.status(400).json({ code: 'invalid_order' });

  const r = await fetch(
    `${url}/rest/v1/${P}orders?select=id,payment_id,product_id,amount,total_amount,quantity,status,buyer_uid,seller_uid,created_at&id=eq.${orderId}&limit=1`,
    { headers }
  );
  const rows = r.ok ? await r.json().catch(() => []) : [];
  const order = rows && rows[0];
  if (!order) return res.status(404).json({ code: 'not_found' });
  if (String(order.buyer_uid) !== String(user.uid)) return res.status(403).json({ code: 'not_your_order' });
  if (order.status === 'delivered') return res.status(200).json({ ok: true, status: 'delivered', code: 'already_delivered' });
  if (order.status !== 'paid' && order.status !== 'paid_held') {
    return res.status(409).json({ code: 'wrong_status', status: order.status });
  }

  const marked = await fetch(`${url}/rest/v1/${P}orders?id=eq.${orderId}`, {
    method: 'PATCH',
    headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'delivered' }),
  }).catch(() => null);
  if (!marked || !marked.ok) return res.status(502).json({ code: 'store_unavailable' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, status: 'delivered' });
}

export default async function handler(req, res) {
  /* ads-list / ads-create / ads-sold / ads-report are answered here and return true. */
  if (await handleAds(req, res)) return;
  const op = String((req.query && req.query.op) || '').toLowerCase();
  if (op === 'orders') return sellerOrders(req, res);
  if (op === 'owner') return whoAmI(req, res);
  if (op === 'myorders') return myOrders(req, res);
  if (op === 'confirm') return confirmReceipt(req, res);
  if (req.method !== 'GET') {
    return res.status(405).json({ code: 'method_not_allowed' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(503).json({ code: 'store_not_configured' });
  }
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const P = process.env.SUPABASE_TABLE_PREFIX || '';
  try {
    const r = await fetch(
      `${url}/rest/v1/${P}products?select=id,seller_name,name,name_ar,name_en,description,description_ar,description_en,details,details_ar,details_en,price,category,image_url,image_url_en,status,created_at&status=eq.active&order=created_at.desc&limit=200`,
      { headers }
    );
    if (!r.ok) {
      return res.status(502).json({ code: 'store_unavailable' });
    }
    const rows = (await r.json()) || [];
    const ids = rows.map((p) => Number(p.id)).filter((n) => Number.isFinite(n));

    const ratings = {};
    if (ids.length) {
      const rr = await fetch(
        `${url}/rest/v1/${P}product_reviews?select=product_id,stars&status=eq.active&product_id=in.(${ids.join(',')})&limit=2000`,
        { headers }
      );
      if (rr.ok) {
        const revs = (await rr.json()) || [];
        for (const rev of revs) {
          const pid = Number(rev.product_id);
          if (!ratings[pid]) ratings[pid] = { sum: 0, count: 0 };
          ratings[pid].sum += Number(rev.stars) || 0;
          ratings[pid].count += 1;
        }
      }
    }

    const products = rows.map((p) => {
      const agg = ratings[Number(p.id)];
      return {
        ...p,
        rating_avg: agg ? Math.round((agg.sum / agg.count) * 10) / 10 : 0,
        rating_count: agg ? agg.count : 0,
      };
    });

    const tags = await loadTags(url, key, P);

    res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30');
    return res.status(200).json({ products, tags });
  } catch (err) {
    return res.status(502).json({ code: 'store_unavailable' });
  }
}
