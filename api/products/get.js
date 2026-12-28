// GET /api/products/get?id=N — one product with its rating and reviews.
// Public. When the caller sends a Pi access token, the response also carries that
// user's own review and whether they have a paid order for this product.

import { verifyUser } from '../pi/approve.js';
import { isLuckCategory, luckPair, loadLuckMessages } from '../../lib/luck.js';

const P = process.env.SUPABASE_TABLE_PREFIX || '';

const SUPABASE_SCHEMA = process.env.SUPABASE_SCHEMA || '';
function dbHeaders(key, extra) {
  const h = { apikey: key, Authorization: `Bearer ${key}` };
  if (SUPABASE_SCHEMA) { h['Accept-Profile'] = SUPABASE_SCHEMA; h['Content-Profile'] = SUPABASE_SCHEMA; }
  return Object.assign(h, extra || {});
}


function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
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

  const id = Number(req.query && (req.query.id || req.query.product));
  if (!Number.isFinite(id) || id < 1) {
    return res.status(400).json({ error: 'invalid_id' });
  }

  const headers = dbHeaders(key);

  try {
    const pRes = await fetch(
      `${url}/rest/v1/${P}products?select=id,seller_uid,seller_name,name,description,details,price,category,image_url,status,created_at&id=eq.${id}&limit=1`,
      { headers }
    );
    if (!pRes.ok) return res.status(502).json({ error: 'store_unavailable' });
    const rows = await pRes.json();
    const product = Array.isArray(rows) && rows[0] ? rows[0] : null;
    if (!product || product.status !== 'active') {
      return res.status(404).json({ error: 'not_found' });
    }

    const rRes = await fetch(
      `${url}/rest/v1/${P}product_reviews?select=uid,user_name,stars,comment,updated_at&product_id=eq.${id}&status=eq.active&order=updated_at.desc&limit=100`,
      { headers }
    );
    const reviews = rRes.ok ? ((await rRes.json()) || []) : [];
    const count = reviews.length;
    const sum = reviews.reduce((acc, row) => acc + (Number(row.stars) || 0), 0);
    const average = count ? Math.round((sum / count) * 10) / 10 : 0;

    let mine = null;
    let canReview = false;
    let luck = null;
    const token = bearerToken(req);
    if (token) {
      const user = await verifyUser(token);
      if (user) {
        const mRes = await fetch(
          `${url}/rest/v1/${P}product_reviews?select=uid,stars,comment,status,updated_at&product_id=eq.${id}&uid=eq.${encodeURIComponent(user.uid)}&limit=1`,
          { headers }
        );
        if (mRes.ok) {
          const found = await mRes.json();
          mine = Array.isArray(found) && found[0] ? found[0] : null;
        }
        const oRes = await fetch(
          `${url}/rest/v1/${P}orders?select=id,memo&buyer_uid=eq.${encodeURIComponent(user.uid)}&product_id=eq.${id}&status=eq.paid&limit=1`,
          { headers }
        );
        if (oRes.ok) {
          const bought = await oRes.json();
          canReview = Array.isArray(bought) && bought.length > 0;
          if (canReview && isLuckCategory(product.category)) {
            const memo = /^luck:(\d+)$/.exec(String((bought[0] && bought[0].memo) || ''));
            if (memo) {
              const messages = await loadLuckMessages(
                { url, key },
                process.env.SUPABASE_TABLE_PREFIX || ''
              );
              const pair = luckPair(Number(memo[1]), messages);
              if (pair) luck = { index: Number(memo[1]), ar: pair.ar, en: pair.en };
            }
          }
        }
      }
    }

    // Never let a personalized answer (own review, purchase state, luck message)
    // sit in a shared cache: that would serve one buyer's data to someone else,
    // and it made a just-submitted review look like it was never saved.
    res.setHeader(
      'Cache-Control',
      token ? 'private, no-store, max-age=0' : 'public, max-age=10, s-maxage=10'
    );
    return res.status(200).json({
      product,
      rating: { average, count },
      reviews: reviews.slice(0, 20).map((row) => ({
        user_name: row.user_name,
        stars: row.stars,
        comment: row.comment,
        updated_at: row.updated_at,
      })),
      mine,
      canReview,
      luck,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
