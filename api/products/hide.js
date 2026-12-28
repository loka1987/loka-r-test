
const P = process.env.SUPABASE_TABLE_PREFIX || '';

const SUPABASE_SCHEMA = process.env.SUPABASE_SCHEMA || '';
function dbHeaders(key, extra) {
  const h = { apikey: key, Authorization: `Bearer ${key}` };
  if (SUPABASE_SCHEMA) { h['Accept-Profile'] = SUPABASE_SCHEMA; h['Content-Profile'] = SUPABASE_SCHEMA; }
  return Object.assign(h, extra || {});
}

// POST /api/products/hide — hide or restore a listing (daily review).
// The admin token is a row in app_settings, not an env var, so no Vercel change is needed.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(503).json({ error: 'store_not_configured' });
  }
  const token = String(req.headers['x-admin-token'] || '').trim();
  if (!token) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  const headers = dbHeaders(key);
  try {
    const settingsRes = await fetch(`${url}/rest/v1/${P}app_settings?select=value&key=eq.admin_token&limit=1`, { headers });
    if (!settingsRes.ok) return res.status(502).json({ error: 'store_unavailable' });
    const rows = await settingsRes.json();
    const expected = Array.isArray(rows) && rows[0] ? String(rows[0].value || '') : '';
    if (!expected || token !== expected) {
      return res.status(401).json({ error: 'unauthorized' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const id = Number(body.id);
    const status = body.status === 'active' ? 'active' : 'hidden';
    if (!id) return res.status(400).json({ error: 'invalid_id' });

    const r = await fetch(`${url}/rest/v1/${P}products?id=eq.${id}`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ status }),
    });
    if (!r.ok) return res.status(502).json({ error: 'update_failed' });
    return res.status(200).json({ updated: true, id, status });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
