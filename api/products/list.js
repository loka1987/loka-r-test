
const P = process.env.SUPABASE_TABLE_PREFIX || '';

const SUPABASE_SCHEMA = process.env.SUPABASE_SCHEMA || '';
function dbHeaders(key, extra) {
  const h = { apikey: key, Authorization: `Bearer ${key}` };
  if (SUPABASE_SCHEMA) { h['Accept-Profile'] = SUPABASE_SCHEMA; h['Content-Profile'] = SUPABASE_SCHEMA; }
  return Object.assign(h, extra || {});
}

// GET /api/products/list — public product list for the storefront, with ratings.
// Reads only active products; the service key never reaches the browser.
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(503).json({ error: 'store_not_configured' });
  }
  const headers = dbHeaders(key);
  try {
    const r = await fetch(
      `${url}/rest/v1/${P}products?select=id,seller_name,name,description,details,price,category,image_url,created_at&status=eq.active&order=created_at.desc&limit=200`,
      { headers }
    );
    if (!r.ok) {
      return res.status(502).json({ error: 'store_unavailable' });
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

    res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30');
    return res.status(200).json({ products });
  } catch (err) {
    return res.status(502).json({ error: 'store_unavailable' });
  }
}
