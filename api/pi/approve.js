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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const KEY = serverKey();
  if (!KEY) {
    return res.status(500).json({ error: 'PI_SECRET_KEY is not configured' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const { paymentId } = body;
  if (!paymentId) {
    return res.status(400).json({ error: 'Missing paymentId' });
  }

  const user = await verifyUser(bearerToken(req));
  if (!user) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const paymentRes = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Key ${KEY}` },
    });
    if (!paymentRes.ok) {
      const error = await paymentRes.json().catch(() => ({ message: 'Pi API error' }));
      return res.status(paymentRes.status).json({ error });
    }
    const payment = await paymentRes.json();
    if (payment && payment.user_uid && payment.user_uid !== user.uid) {
      return res.status(403).json({ error: 'forbidden' });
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
    return res.status(response.status).json({ error });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
