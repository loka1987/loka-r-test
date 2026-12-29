/* i18n-allow-arabic: product screening list — data, not UI text. */
// POST /api/products/create — a Pioneer lists a product.
// Identity comes from GET /v2/me with the caller's Pi access token (never the body).
// Moderation is after publication: the product goes live immediately, and an
// automatic filter rejects abusive / political / religious / duplicate listings.

import { verifyUser } from '../pi/approve.js';
import { isOwner } from '../../lib/owner.js';

const CATEGORIES = ['Digital', 'Services', 'Design', 'Other'];
const MAX_IMAGE_BYTES = 400 * 1024;

/* Testnet and mainnet share one Supabase project for now, so their images would
   land in one public bucket. SUPABASE_STORAGE_BUCKET keeps them apart: testnet
   points at its own bucket, mainnet keeps the default. */
function bucketName() {
  const explicit = String(process.env.SUPABASE_STORAGE_BUCKET || '').trim();
  if (explicit) return explicit;
  /* No variable set: follow the table prefix, which is what already separates the
     two deployments. Testnet writes to products_test, mainnet to products. */
  return String(process.env.SUPABASE_TABLE_PREFIX || '').trim() ? 'products_test' : 'products';
}
const BUCKET = bucketName();

// Simple keyword screen. It is a first pass, not a substitute for the daily review.
const BLOCKED = [
  'سياسة', 'سياسي', 'انتخابات', 'دين', 'ديني', 'إسلام', 'مسيحية', 'يهودية', 'فتوى', 'جهاد',
  'sex', 'porn', 'nude', 'escort', 'drugs', 'cocaine', 'weapon', 'gun for sale',
  'politics', 'election', 'religion', 'islam', 'christian', 'jihad', 'terror',
  'كسب سريع', 'ربح مضمون', 'استثمار مضمون', 'money doubling', 'guaranteed profit'
];

function bearerToken(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

function clean(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

/* Delivery text is often a code or a set of lines. Collapsing whitespace the way
   clean() does would glue the lines together, so only tidy the spacing here. */
function cleanMultiline(value) {
  return String(value == null ? '' : value)
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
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
  const tablePrefix = process.env.SUPABASE_TABLE_PREFIX || '';
  if (!url || !key) {
    return res.status(503).json({ code: 'store_not_configured' });
  }

  const user = await verifyUser(bearerToken(req));
  if (!user) {
    return res.status(401).json({ code: 'unauthorized' });
  }
  /* Loka sells its own products for now: listing is the owner's alone. */
  if (!(await isOwner({ url, key, P: tablePrefix }, user))) {
    return res.status(403).json({ code: 'sellers_closed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const name = clean(body.name);
  const description = clean(body.description);
  const details = clean(body.details);
  const category = clean(body.category);
  const price = Number(body.price);
  const image = typeof body.image === 'string' ? body.image : '';
  const delivery = cleanMultiline(body.delivery).slice(0, 1000);

  if (name.length < 3 || name.length > 80) return res.status(400).json({ code: 'invalid_name' });
  if (description.length < 20 || description.length > 800) return res.status(400).json({ code: 'invalid_description' });
  if (details.length > 200) return res.status(400).json({ code: 'invalid_details' });
  if (!image) return res.status(400).json({ code: 'image_required' });
  if (!CATEGORIES.includes(category)) return res.status(400).json({ code: 'invalid_category' });
  /* A digital product with nothing to deliver leaves the buyer with an empty order. */
  if (category === 'Digital' && !delivery) return res.status(400).json({ code: 'delivery_required' });
  if (!Number.isFinite(price) || price < 0.01 || price > 1000) return res.status(400).json({ code: 'invalid_price' });
  if (blocked(name + ' ' + description + ' ' + details + ' ' + delivery)) return res.status(400).json({ code: 'blocked_content' });

  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };

  try {
    const dupRes = await fetch(
      `${url}/rest/v1/${tablePrefix}products?select=id&seller_uid=eq.${encodeURIComponent(user.uid)}&status=neq.hidden&name=ilike.${encodeURIComponent(name)}&limit=1`,
      { headers }
    );
    if (dupRes.ok) {
      const dup = await dupRes.json();
      if (Array.isArray(dup) && dup.length) {
        return res.status(409).json({ code: 'duplicate_product' });
      }
    }

    let imageUrl = null;
    if (image) {
      const match = /^data:(image\/(png|jpeg|webp));base64,(.+)$/.exec(image);
      if (!match) return res.status(400).json({ code: 'invalid_image' });
      const mime = match[1];
      const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
      const bytes = Buffer.from(match[3], 'base64');
      if (bytes.length > MAX_IMAGE_BYTES) return res.status(400).json({ code: 'image_too_large' });
      const path = `${user.uid}/${Date.now()}.${ext}`;
      const up = await fetch(`${url}/storage/v1/object/${BUCKET}/${path}`, {
        method: 'POST',
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': mime, 'x-upsert': 'false' },
        body: bytes,
      });
      if (!up.ok) {
        return res.status(502).json({ code: 'image_upload_failed' });
      }
      imageUrl = `${url}/storage/v1/object/public/${BUCKET}/${path}`;
    }

    const row = {
      seller_uid: user.uid,
      seller_name: user.username || user.uid,
      name,
      description,
      details: details || null,
      price: Math.round(price * 100) / 100,
      category,
      image_url: imageUrl,
      status: 'active',
    };

    const ins = await fetch(`${url}/rest/v1/${tablePrefix}products`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify(row),
    });
    if (!ins.ok) {
      const detail = (await ins.text().catch(() => '')).slice(0, 300);
      return res.status(502).json({ code: 'insert_failed', detail });
    }
    const created = await ins.json();
    const saved = Array.isArray(created) ? created[0] : created;
    if (delivery && saved && saved.id) {
      const tablePrefix = process.env.SUPABASE_TABLE_PREFIX || '';
      await fetch(`${url}/rest/v1/${tablePrefix}app_settings?on_conflict=key`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ key: `delivery:${saved.id}`, value: delivery }),
      }).catch(() => null);
    }
    return res.status(200).json({ product: saved });
  } catch (err) {
    console.error('handler failed:', err);
    return res.status(500).json({ code: 'server_error' });
  }
}
