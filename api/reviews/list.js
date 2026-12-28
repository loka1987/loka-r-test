// GET /api/reviews/list — public app rating summary.
// When the caller sends a Pi access token, the response also carries that user's own
// review (so the UI can show their stars and let them edit instead of adding a row).

import { verifyUser } from '../pi/approve.js';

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

  const headers = dbHeaders(key);

  try {
    const r = await fetch(
      `${url}/rest/v1/${P}app_reviews?select=uid,user_name,stars,comment,updated_at&status=eq.active&order=updated_at.desc&limit=500`,
      { headers }
    );
    if (!r.ok) {
      return res.status(502).json({ error: 'store_unavailable' });
    }
    const rows = (await r.json()) || [];
    const count = rows.length;
    const sum = rows.reduce((acc, row) => acc + (Number(row.stars) || 0), 0);
    const average = count ? Math.round((sum / count) * 10) / 10 : 0;

    let mine = null;
    const token = bearerToken(req);
    if (token) {
      const user = await verifyUser(token);
      if (user) {
        const m = await fetch(
          `${url}/rest/v1/${P}app_reviews?select=uid,user_name,stars,comment,status,updated_at&uid=eq.${encodeURIComponent(user.uid)}&limit=1`,
          { headers }
        );
        if (m.ok) {
          const found = await m.json();
          mine = Array.isArray(found) && found[0] ? found[0] : null;
        }
      }
    }

    res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30');
    return res.status(200).json({
      average,
      count,
      reviews: rows.slice(0, 10).map((row) => ({
        user_name: row.user_name,
        stars: row.stars,
        comment: row.comment,
        updated_at: row.updated_at,
      })),
      mine,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
