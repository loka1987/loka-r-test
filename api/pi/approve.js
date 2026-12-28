// Vercel Serverless Function — Mainnet
// Route: POST /api/pi/approve
// Env: PI_SECRET_KEY (the Mainnet app's Server API Key from the Pi Developer Portal)
//
// Flow per Pi docs (pi-sdk-docs/platform/Payments): the frontend sends the PaymentID,
// the server approves it with the Server API Key.
// The caller is verified with the user's access token against GET /v2/me
// (pi-sdk-docs/Platform: "validate a user session from your backend via GET /me").

const PI_API_BASE = 'https://api.minepi.com/v2';

function serverKey() {
  // The key stored in Vercel once contained an invisible U+200F character at its
  // start (from copy-paste), which broke fetch() headers with a ByteString error.
  return (process.env.PI_SECRET_KEY || '').replace(/[^\x20-\x7E]/g, '').trim();
}

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

export async function verifyUser(token) {
  if (!token) return null;
  try {
    const res = await fetch(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const user = await res.json().catch(() => null);
    return user && user.uid ? user : null;
  } catch (err) {
    return null;
  }
}

function storeEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

// The daily-luck product is one per person: refuse to create a second payment
// for a buyer who already has a paid order for it. Server-side, not just UI.
async function alreadyBoughtLuck(user, metadata) {
  const env = storeEnv();
  if (!env) return false;
  const items = metadata && Array.isArray(metadata.products) ? metadata.products : [];
  const ids = items.map((it) => Number(it && it.id)).filter((n) => Number.isFinite(n));
  if (!ids.length) return false;
  const prefix = process.env.SUPABASE_TABLE_PREFIX || '';
  const headers = { apikey: env.key, Authorization: `Bearer ${env.key}` };
  const pRes = await fetch(`${env.url}/rest/v1/${prefix}products?select=id,category&id=in.(${ids.join(',')})`, { headers });
  if (!pRes.ok) return false;
  const rows = await pRes.json().catch(() => []);
  const luck = (rows || []).find((row) => String(row.category || '').trim().toLowerCase() === 'luck');
  if (!luck) return false;
  const oRes = await fetch(
    `${env.url}/rest/v1/${prefix}orders?select=id&buyer_uid=eq.${encodeURIComponent(user.uid)}&product_id=eq.${luck.id}&status=eq.paid&limit=1`,
    { headers }
  );
  if (!oRes.ok) return false;
  const found = await oRes.json().catch(() => []);
  return Array.isArray(found) && found.length > 0;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ code: 'method_not_allowed' });
  }

  const KEY = serverKey();
  if (!KEY) {
    return res.status(500).json({ code: 'server_misconfigured' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const { paymentId } = body;
  if (!paymentId) {
    return res.status(400).json({ code: 'missing_payment_id' });
  }

  const user = await verifyUser(bearerToken(req));
  if (!user) {
    return res.status(401).json({ code: 'unauthorized' });
  }

  try {
    const paymentRes = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Key ${KEY}` },
    });
    if (!paymentRes.ok) {
      const error = await paymentRes.json().catch(() => ({ message: 'Pi API error' }));
      return res.status(paymentRes.status).json({ code: 'pi_api_error' });
    }
    const payment = await paymentRes.json();
    if (payment && payment.user_uid && payment.user_uid !== user.uid) {
      return res.status(403).json({ code: 'forbidden' });
    }

    if (await alreadyBoughtLuck(user, payment && payment.metadata)) {
      return res.status(409).json({ code: 'already_bought' });
    }

    const response = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}/approve`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return res.status(200).json({ approved: true });
    }
    const error = await response.json().catch(() => ({ message: 'Pi API error' }));
    return res.status(response.status).json({ code: 'pi_api_error' });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}
