/* Classified ads — "sell anything". Cash on delivery only: nothing in this file
   moves money, and there is no Pi payment anywhere in this path.
   The buyer and the seller settle in person.

   Written from the code Claude produced for this feature, then reviewed and
   adapted to this repo: the Pi token check goes through verifyUser, the table
   and the photo bucket follow SUPABASE_TABLE_PREFIX, and the keyword screen is
   the one /api/products/create already uses.

   i18n-allow-arabic: the moderation keyword list is data, not UI text. */

import { verifyUser } from '../api/pi/approve.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLS = 'id,seller_name,title,description,country,city,price,contact_type,contact,photos,created_at';
const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 400 * 1024;
const POSTS_PER_DAY = 5;
const PAGE = 20;

/* First pass, not a substitute for reading the ads. Politics and religion are out
   (the same rule as the store), and so are the "guaranteed profit" lures a scam
   ad opens with. */
const BLOCKED = [
  'سياسة', 'سياسي', 'انتخابات', 'دين', 'ديني', 'إسلام', 'مسيحية', 'يهودية', 'فتوى', 'جهاد',
  'sex', 'porn', 'nude', 'escort', 'drugs', 'cocaine', 'weapon', 'gun for sale',
  'politics', 'election', 'religion', 'islam', 'christian', 'jihad', 'terror',
  'كسب سريع', 'ربح مضمون', 'استثمار مضمون', 'money doubling', 'guaranteed profit',
];

function store() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const P = process.env.SUPABASE_TABLE_PREFIX || '';
  return {
    url,
    key,
    P,
    /* testnet: test_ads, mainnet: ads — the same rule the tables follow. */
    bucket: `${P}ads`,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  };
}

function bearer(req) {
  const raw = req.headers.authorization || req.headers.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(raw));
  return match ? match[1].trim() : '';
}

function body(req) {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body || '{}');
    } catch (error) {
      return {};
    }
  }
  return req.body || {};
}

async function db(env, path, method = 'GET', row) {
  return fetch(`${env.url}/rest/v1/${env.P}${path}`, {
    method,
    headers: { ...env.headers, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: row === undefined ? undefined : JSON.stringify(row),
  });
}

/* A field that has to be there, between two lengths, and nothing else. */
function text(value, min, max) {
  const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return clean.length >= min && clean.length <= max ? clean : null;
}

/* Whole words only. Substring matching refused good ads: "مدينة نصر" contains
   "دين", and "unisex" contains "sex". Every word is compared on its own, and a
   multi-word term is compared as a run of words. Returns the term that matched,
   so the page can say which word it refused. */
function words(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\u064b-\u0652\u0670\u0640]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

/* The Arabic article rides on the front of a word: "الدين" is the same word as
   "دين" for this screen. Only the article comes off, so "مدينة" is untouched. */
function bare(word) {
  return word.replace(/^(?:و|ف|ب|ك|ل)?ال/, '');
}

function blocked(all) {
  const list = words(all);
  const set = new Set(list);
  const bareSet = new Set(list.map(bare));
  const joined = ` ${list.join(' ')} `;
  for (const term of BLOCKED) {
    const parts = words(term);
    if (!parts.length) continue;
    if (parts.length === 1) {
      if (set.has(parts[0]) || bareSet.has(parts[0])) return term;
    } else if (joined.includes(` ${parts.join(' ')} `)) {
      return term;
    }
  }
  return null;
}

/* The browser sends JPEG data URLs it resized itself. Anything that is not a
   real JPEG is refused before it reaches the bucket. */
function jpegBytes(dataUrl) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!match) return null;
  const bytes = Buffer.from(match[1], 'base64');
  if (!bytes.length || bytes.length > MAX_PHOTO_BYTES) return null;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return null;
  return bytes;
}

const ops = {
  /* GET ?op=ads-list[&mine=1][&before=ISO] — the public feed. Signing in is
     optional; with a token each card says whether the ad is yours. */
  async 'ads-list'(req, res) {
    const token = bearer(req);
    const me = token ? await verifyUser(token) : null;
    const mine = String(req.query.mine || '') === '1';
    if (mine && !me) return res.status(401).json({ error: 'auth' });

    const query = new URLSearchParams({
      select: `${COLS},seller_uid`,
      status: 'eq.active',
      expires_at: `gt.${new Date().toISOString()}`,
      order: 'created_at.desc',
      limit: String(PAGE),
    });
    if (mine) query.set('seller_uid', `eq.${me.uid}`);
    if (!isNaN(Date.parse(req.query.before || ''))) query.set('created_at', `lt.${req.query.before}`);

    const r = await db(req.store, `ads?${query}`);
    if (!r.ok) {
      const detail = (await r.text().catch(() => '')).slice(0, 300);
      console.error('ads list failed:', r.status, detail);
      return res.status(502).json({ error: 'db', detail });
    }
    const items = (await r.json()).map(({ seller_uid, contact, contact_type, ...rest }) => ({
      ...rest,
      /* The number belongs to the seller, not to the open web: a visitor who has
         not signed in gets the ad without it. */
      ...(me ? { contact, contact_type } : {}),
      mine: seller_uid === (me && me.uid),
    }));
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ items });
  },

  /* POST ?op=ads-create — any signed-in Pioneer may post. Five a day, four
     photos, cash on delivery. */
  async 'ads-create'(req, res, me, env) {
    const b = body(req);
    const row = {
      seller_uid: me.uid,
      /* The seller's name is the Pi username, never a free field: nobody posts
         under someone else's name. */
      seller_name: text(me.username, 2, 60) || text(me.uid, 2, 60),
      title: text(b.title, 3, 80),
      description: text(b.description, 10, 2000),
      country: text(b.country, 2, 60),
      city: text(b.city, 2, 60),
      price: Number(b.price),
      contact_type: ['phone', 'whatsapp'].includes(b.contact_type) ? b.contact_type : null,
      contact: /^\+[1-9]\d{7,14}$/.test(String(b.contact || '')) ? String(b.contact) : null,
    };
    if (Object.values(row).includes(null) || !(row.price > 0 && row.price < 1e9)) {
      return res.status(400).json({ error: 'fields' });
    }
    const bad = blocked(`${row.title} ${row.description}`);
    if (bad) {
      return res.status(400).json({ error: 'blocked', word: bad });
    }

    const files = Array.isArray(b.photos) && b.photos.length && b.photos.length <= MAX_PHOTOS
      ? b.photos.map(jpegBytes)
      : [];
    if (!files.length || files.includes(null)) return res.status(400).json({ error: 'photos' });

    const since = new Date(Date.now() - 86400000).toISOString();
    const count = await db(env, `ads?select=id&seller_uid=eq.${encodeURIComponent(me.uid)}&created_at=gt.${since}&limit=${POSTS_PER_DAY}`);
    if (!count.ok) return res.status(502).json({ error: 'db' });
    if ((await count.json()).length >= POSTS_PER_DAY) return res.status(429).json({ error: 'limit' });

    row.photos = [];
    for (const bytes of files) {
      const name = `${me.uid}/${Date.now()}-${row.photos.length}.jpg`;
      const up = await fetch(`${env.url}/storage/v1/object/${env.bucket}/${name}`, {
        method: 'POST',
        headers: { ...env.headers, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' },
        body: bytes,
      });
      if (!up.ok) return res.status(502).json({ error: 'upload' });
      row.photos.push(`${env.url}/storage/v1/object/public/${env.bucket}/${name}`);
    }

    const ins = await db(env, 'ads', 'POST', row);
    if (!ins.ok) {
      const detail = (await ins.text().catch(() => '')).slice(0, 200);
      console.error('ads insert failed:', detail);
      return res.status(502).json({ error: 'db' });
    }
    const saved = (await ins.json())[0] || null;
    return res.status(201).json({ ok: true, ad: saved });
  },

  /* POST ?op=ads-sold — the seller takes the ad down. Nobody else can. */
  async 'ads-sold'(req, res, me, env) {
    const id = body(req).id;
    if (!UUID.test(String(id || ''))) return res.status(400).json({ error: 'id' });
    const r = await db(
      env,
      `ads?id=eq.${encodeURIComponent(id)}&seller_uid=eq.${encodeURIComponent(me.uid)}&status=eq.active`,
      'PATCH',
      { status: 'sold', sold_at: new Date().toISOString() }
    );
    if (!r.ok) return res.status(502).json({ error: 'db' });
    const done = (await r.json()).length;
    return res.status(done ? 200 : 403).json(done ? { ok: true } : { error: 'forbidden' });
  },

  /* POST ?op=ads-report — anyone signed in may flag an ad, once. */
  async 'ads-report'(req, res, me, env) {
    const { id, reason } = body(req);
    if (!UUID.test(String(id || ''))) return res.status(400).json({ error: 'id' });
    const exists = await db(env, `ads?select=id&id=eq.${encodeURIComponent(id)}&limit=1`);
    if (!exists.ok) return res.status(502).json({ error: 'db' });
    if (!(await exists.json()).length) return res.status(404).json({ error: 'id' });

    const r = await db(env, 'ad_reports', 'POST', {
      ad_id: id,
      reporter_uid: me.uid,
      reason: text(reason, 1, 300),
    });
    if (r.status === 409) return res.status(409).json({ error: 'reported' });
    if (!r.ok) return res.status(502).json({ error: 'db' });
    return res.status(200).json({ ok: true });
  },
};

/* Called first by an existing handler (see /api/products/list), so the ads cost
   no extra serverless function. Returns true when it answered the request. */
export async function handleAds(req, res) {
  const op = String((req.query && req.query.op) || '').toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(ops, op)) return false;

  const env = store();
  if (!env) {
    res.status(503).json({ error: 'store_not_configured' });
    return true;
  }
  req.store = env;

  try {
    if (req.method !== (op === 'ads-list' ? 'GET' : 'POST')) {
      res.status(405).json({ error: 'method_not_allowed' });
    } else if (op === 'ads-list') {
      await ops[op](req, res, env);
    } else {
      const me = await verifyUser(bearer(req));
      if (!me) res.status(401).json({ error: 'auth' });
      else await ops[op](req, res, me, env);
    }
  } catch (error) {
    console.error('ads handler failed:', error);
    res.status(500).json({ error: 'server' });
  }
  return true;
}
