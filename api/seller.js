// /api/seller — the seller's own orders and money.
// Identity comes from the caller's Pi access token (never the query string),
// and a seller only ever sees rows where orders.seller_uid is their own uid.
// Money stays in the app wallet; this endpoint only reports the seller's share.

import { verifyUser } from './pi/approve.js';

const FEE_PERCENT = 10; // the platform's share of every sale

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

function money(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(503).json({ error: 'store_not_configured' });
  }

  const user = await verifyUser(bearerToken(req));
  if (!user) {
    return res.status(401).json({ error: 'unauthorized' });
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
      return res.status(502).json({ error: 'orders_unavailable', detail });
    }
    const rows = (await r.json()) || [];

    const ids = [...new Set(rows.map((o) => Number(o.product_id)).filter((n) => Number.isFinite(n)))];
    const names = {};
    if (ids.length) {
      const pr = await fetch(`${url}/rest/v1/${P}products?select=id,name&id=in.(${ids.join(',')})`, { headers });
      if (pr.ok) {
        for (const p of (await pr.json()) || []) names[Number(p.id)] = p.name;
      }
    }

    let gross = 0;
    const orders = rows.map((o) => {
      const amount = money(o.amount != null ? o.amount : o.total_amount);
      gross += amount;
      return {
        id: o.id,
        payment_id: o.payment_id,
        product_id: Number(o.product_id),
        product_name: names[Number(o.product_id)] || null,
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
    return res.status(500).json({ error: err.message });
  }
}
