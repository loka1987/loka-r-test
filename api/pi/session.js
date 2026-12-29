// Vercel Serverless Function
// Route: GET /api/pi/session
// Env: PI_SECRET_KEY (Server API Key from the Pi Developer Portal)
//
// The app may remember a Pi session across visits, but a saved token is only a
// hint. This endpoint asks Pi (GET /v2/me) whether the token is still good, and
// answers with the verified username. It grants nothing: every money and review
// request still verifies its own bearer token on the server.

const PI_API_BASE = 'https://api.minepi.com/v2';

function serverKey() {
  return (process.env.PI_SECRET_KEY || '').replace(/[^\x20-\x7E]/g, '').trim();
}

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ code: 'method_not_allowed' });
  }

  const token = bearerToken(req);
  if (!token) return res.status(401).json({ valid: false, code: 'no_token' });

  if (!serverKey()) return res.status(503).json({ valid: false, code: 'not_configured' });

  try {
    const me = await fetch(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!me.ok) return res.status(401).json({ valid: false, code: 'invalid_session' });
    const user = await me.json().catch(() => null);
    if (!user || !user.uid) return res.status(401).json({ valid: false, code: 'invalid_session' });
    return res.status(200).json({
      valid: true,
      user: { username: user.username || '', uid: user.uid },
    });
  } catch (err) {
    return res.status(502).json({ valid: false, code: 'verify_failed' });
  }
}
