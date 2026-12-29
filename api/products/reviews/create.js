/* i18n-allow-arabic: review screening list — data, not UI text. */
// POST /api/products/reviews/create — a buyer rates one product.
// Only a user with a paid order row for this product may review it, and only once
// per product (upsert on product_id + uid). Moderation is after publication.

import { verifyUser } from '../../pi/approve.js';

const MAX_COMMENT = 500;

const BLOCKED = [
  'سياسة', 'سياسي', 'انتخابات', 'دين', 'ديني', 'إسلام', 'مسيحية', 'يهودية', 'فتوى', 'جهاد',
  'sex', 'porn', 'nude', 'escort', 'drugs', 'cocaine', 'weapon', 'gun for sale',
  'politics', 'election', 'religion', 'islam', 'christian', 'jihad', 'terror',
  'كسب سريع', 'ربح مضمون', 'استثمار مضمون', 'money doubling', 'guaranteed profit',
  'كلب', 'حمار', 'غبي', 'حقير', 'تافه', 'idiot', 'stupid', 'scam', 'نصب', 'احتيال'
];

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

function clean(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function blocked(text) {
  const lower = text.toLowerCase();
  return BLOCKED.some((w) => lower.includes(w));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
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

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const productId = Number(body.productId || body.product_id);
  const stars = Number(body.stars);
  const comment = clean(body.comment);

  if (!Number.isFinite(productId) || productId < 1) return res.status(400).json({ code: 'invalid_product' });
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ code: 'invalid_stars' });
  if (comment.length > MAX_COMMENT) return res.status(400).json({ code: 'invalid_comment' });
  if (blocked(comment)) return res.status(400).json({ code: 'blocked_content' });

  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  // Same prefix as the store, so a testnet buyer's paid order is found in test_orders.
  const P = process.env.SUPABASE_TABLE_PREFIX || '';

  try {
    const oRes = await fetch(
      `${url}/rest/v1/${P}orders?select=id&buyer_uid=eq.${encodeURIComponent(user.uid)}&product_id=eq.${productId}&status=eq.paid&limit=1`,
      { headers }
    );
    if (!oRes.ok) return res.status(502).json({ code: 'store_unavailable' });
    const bought = await oRes.json();
    if (!Array.isArray(bought) || !bought.length) {
      return res.status(403).json({ code: 'not_buyer' });
    }

    const row = {
      product_id: productId,
      uid: String(user.uid),
      user_name: user.username || String(user.uid),
      stars,
      comment: comment || null,
      status: 'active',
      updated_at: new Date().toISOString(),
    };

    const ins = await fetch(`${url}/rest/v1/${P}product_reviews?on_conflict=product_id,uid`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(row),
    });
    if (!ins.ok) {
      const detail = (await ins.text().catch(() => '')).slice(0, 300);
      return res.status(502).json({ code: 'insert_failed', detail });
    }
    const created = await ins.json();
    return res.status(200).json({ review: Array.isArray(created) ? created[0] : created });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}
