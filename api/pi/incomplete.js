// Vercel Serverless Function — Mainnet
// Route: POST /api/pi/incomplete
// Resolves an incomplete payment reported by the SDK's onIncompletePaymentFound.
// Pi docs (pi-sdk-docs/platform/SdkReference): an incomplete payment is one that was
// submitted to the blockchain but where status.developer_completed is still false, and
// "it is your responsibility to complete the corresponding payment ... before you can
// request a new payment from the user".
// The server re-reads the payment from Pi and completes it when a transaction exists,
// otherwise cancels it. Nothing is trusted from the browser beyond the payment id.

import { verifyUser } from './approve.js';
import { grantForPayment } from './complete.js';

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
    if (payment.status && payment.status.developer_completed) {
      return res.status(200).json({ resolved: true, already: true, action: 'none' });
    }
    if (payment.status && (payment.status.cancelled || payment.status.user_cancelled)) {
      return res.status(200).json({ resolved: true, already: true, action: 'none' });
    }

    const txid = payment.transaction && payment.transaction.txid;

    if (txid) {
      const done = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}/complete`, {
        method: 'POST',
        headers: { Authorization: `Key ${KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ txid }),
      });
      if (!done.ok) {
        const error = await done.json().catch(() => ({ message: 'Pi API error' }));
        return res.status(done.status).json({ code: 'pi_api_error' });
      }
      const data = await done.json().catch(() => ({}));
      const completed = data && data.identifier ? data : (data.payment || payment);
      const result = await grantForPayment(completed, user);
      return res.status(200).json({ resolved: true, action: 'completed', granted: result.granted, reason: result.reason || null });
    }

    const cancelled = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Key ${KEY}`, 'Content-Type': 'application/json' },
    });
    if (!cancelled.ok) {
      const error = await cancelled.json().catch(() => ({ message: 'Pi API error' }));
      return res.status(cancelled.status).json({ code: 'pi_api_error' });
    }
    return res.status(200).json({ resolved: true, action: 'cancelled' });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}
