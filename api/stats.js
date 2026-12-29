// /api/stats — one function for the private counters (Hobby plan allows 12 functions).
//   POST ?op=hit      anonymous page view (random browser id + path, nothing personal)
//   POST ?op=login    remembers a Pi sign-in (uid from /v2/me only)
//   GET  ?op=summary  the numbers, protected by the private stats token (?k= or x-stats-token)

import { verifyUser } from './pi/approve.js';

const P = process.env.SUPABASE_TABLE_PREFIX || '';

function clean(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

function storeEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

function cairoDayStart() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo', hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts = fmt.formatToParts(now).reduce((acc, p) => { acc[p.type] = p.value; return acc; }, {});
  const asUTC = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour) % 24, Number(parts.minute), Number(parts.second));
  const offsetMs = asUTC - now.getTime();
  const local = new Date(now.getTime() + offsetMs);
  const midnightLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return new Date(midnightLocal - offsetMs).toISOString();
}

async function hit(req, res) {
  const env = storeEnv();
  if (!env) return res.status(204).end();
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; } })() : (req.body || {});
  const visitorId = clean(body.visitorId || body.visitor_id, 64);
  const path = clean(body.path, 120) || '/';
  if (!visitorId || visitorId.length < 6) return res.status(204).end();
  try {
    await fetch(`${env.url}/rest/v1/${P}visits`, {
      method: 'POST',
      headers: { apikey: env.key, Authorization: `Bearer ${env.key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ visitor_id: visitorId, path }),
    });
  } catch (err) { /* counting must never break the page */ }
  return res.status(204).end();
}

async function login(req, res) {
  const env = storeEnv();
  if (!env) return res.status(204).end();
  const user = await verifyUser(bearerToken(req));
  if (!user) return res.status(401).json({ code: 'unauthorized' });
  try {
    await fetch(`${env.url}/rest/v1/${P}pi_logins?on_conflict=uid`, {
      method: 'POST',
      headers: { apikey: env.key, Authorization: `Bearer ${env.key}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ uid: String(user.uid), user_name: user.username || null, last_seen: new Date().toISOString() }),
    });
  } catch (err) { /* never block the login flow */ }
  return res.status(204).end();
}

async function readSetting(env, key) {
  const r = await fetch(`${env.url}/rest/v1/${P}app_settings?select=value&key=eq.${encodeURIComponent(key)}&limit=1`, {
    headers: { apikey: env.key, Authorization: `Bearer ${env.key}` },
  });
  if (!r.ok) return '';
  const rows = await r.json();
  return Array.isArray(rows) && rows[0] ? String(rows[0].value || '') : '';
}

// A remembered Pi session is only a hint: ask Pi whether the token is still
// good. Grants nothing; money and review requests verify their own token.
async function session(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ valid: false, code: 'no_token' });
  const user = await verifyUser(token);
  if (!user) return res.status(401).json({ valid: false, code: 'invalid_session' });
  return res.status(200).json({ valid: true, user: { username: user.username || '', uid: user.uid } });
}

async function summary(req, res) {
  const env = storeEnv();
  if (!env) return res.status(503).json({ code: 'store_not_configured' });

  const headers = { apikey: env.key, Authorization: `Bearer ${env.key}` };
  try {
    // Layer 1: a signed-in Pi user whose username is on the allow list.
    const allowedRaw = await readSetting(env, 'stats_username');
    const allowed = allowedRaw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

    let allowedByUser = false;
    const bearer = bearerToken(req);
    if (bearer && allowed.length) {
      const user = await verifyUser(bearer);
      const who = user && user.username ? String(user.username).trim().toLowerCase() : '';
      allowedByUser = !!who && allowed.includes(who);
    }

    // Layer 2: the private stats token, so the page also opens from a normal browser.
    const token = String(req.headers['x-stats-token'] || (req.query && req.query.k) || '').trim();
    let allowedByToken = false;
    if (token) {
      const expected = await readSetting(env, 'stats_token');
      allowedByToken = !!expected && token === expected;
    }

    if (!allowedByUser && !allowedByToken) {
      return res.status(404).json({ code: 'not_found' });
    }

    const dayStart = cairoDayStart();
    const rpc = await fetch(`${env.url}/rest/v1/rpc/${P}stats_summary`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ day_start: dayStart }),
    });
    if (!rpc.ok) {
      const detail = (await rpc.text().catch(() => '')).slice(0, 300);
      return res.status(502).json({ code: 'stats_failed', detail });
    }
    const data = await rpc.json();

    let users = [];
    const listRes = await fetch(
      `${env.url}/rest/v1/${P}pi_logins?select=user_name,first_seen,last_seen&order=last_seen.desc&limit=200`,
      { headers }
    );
    if (listRes.ok) users = (await listRes.json()) || [];

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ stats: data, users, day_start: dayStart });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}

/* Public: which network this deployment is. The page, the banner and the Pi payment flag
   all read this one value, so the label can never disagree with the network in use. */
function networkConfig(req, res) {
  const raw = String(process.env.PI_NETWORK || '').trim().toLowerCase();
  const network = raw === 'testnet' || raw === 'mainnet' ? raw : null;
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ network });
}

export default async function handler(req, res) {
  if (String((req.query && req.query.op) || '') === 'config') {
    return networkConfig(req, res);
  }
  const op = String((req.query && req.query.op) || '').toLowerCase();
  if (op === 'hit') return hit(req, res);
  if (op === 'login') return login(req, res);
  if (op === 'session') return session(req, res);
  if (op === 'summary') return summary(req, res);
  return res.status(400).json({ code: 'unknown_op' });
}
