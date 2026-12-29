/* Where a product image lands. Testnet and mainnet share a Supabase project for
   now, so the bucket is what keeps the two sets of images apart: the bucket name
   comes from SUPABASE_STORAGE_BUCKET, and this test pins that it is actually used
   — in the upload path and in the public URL written to the product row. */

import test from 'node:test';
import assert from 'node:assert/strict';

process.env.PI_SECRET_KEY = 'test-server-key';
process.env.SUPABASE_URL = 'https://sb.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role';
process.env.SUPABASE_TABLE_PREFIX = 'test_';
process.env.OWNER_USERNAMES = 'kiro';
process.env.SUPABASE_STORAGE_BUCKET = 'products_test';

const USER = { uid: 'u1', username: 'kiro' };

function json(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

function install() {
  const calls = [];
  const inserted = [];
  globalThis.fetch = async (rawUrl, init = {}) => {
    const url = new URL(String(rawUrl));
    const method = String(init.method || 'GET').toUpperCase();
    calls.push({ url: String(rawUrl), method });

    if (url.host === 'api.minepi.com' && url.pathname === '/v2/me') return json(USER);

    if (url.pathname.startsWith('/storage/v1/object/')) {
      return json({ Key: url.pathname }, 200);
    }

    if (url.pathname === '/rest/v1/test_products' && method === 'GET') return json([]); // no duplicate
    if (url.pathname === '/rest/v1/test_products' && method === 'POST') {
      const row = JSON.parse(init.body);
      inserted.push(row);
      return json([{ ...row, id: 42 }]);
    }
    if (url.pathname === '/rest/v1/test_app_settings') return json([{ value: 'kiro' }]);
    return json({});
  };
  return { calls, inserted };
}

const ONE_PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function call(handler, body) {
  const req = { method: 'POST', body, headers: { authorization: 'Bearer user-token' }, query: {} };
  const out = { status: 200, body: null };
  const res = {
    status(code) { out.status = code; return res; },
    json(payload) { out.body = payload; return res; },
    end() { return res; },
    setHeader() {},
  };
  await handler(req, res);
  return out;
}

test('a testnet product image is uploaded to its own bucket, not the shared one', async () => {
  const { calls, inserted } = install();
  const { default: create } = await import('../api/products/create.js');

  const out = await call(create, {
    name: 'Sticker pack',
    description: 'A pack of five stickers for the testnet store',
    details: 'Instant download',
    delivery: 'https://example.test/stickers.zip',
    price: 0.5,
    category: 'Digital',
    image: ONE_PIXEL_PNG,
  });

  assert.equal(out.status, 200, JSON.stringify(out.body));

  const upload = calls.find((c) => c.url.includes('/storage/v1/object/'));
  assert.ok(upload, 'the image must be uploaded');
  assert.ok(
    upload.url.includes('/storage/v1/object/products_test/'),
    `upload went to ${upload.url}`
  );
  assert.ok(
    !/\/storage\/v1\/object\/products\//.test(upload.url),
    'the shared bucket must not be used on testnet'
  );

  const row = inserted[0];
  assert.ok(row.image_url.includes('/object/public/products_test/'), row.image_url);
});

test('with no env var, the table prefix picks products_test', async () => {
  delete process.env.SUPABASE_STORAGE_BUCKET;
  process.env.SUPABASE_TABLE_PREFIX = 'test_';
  const { calls } = install();
  const { default: create } = await import(`../api/products/create.js?prefix=${Date.now()}`);

  const out = await call(create, {
    name: 'Prefix pack',
    description: 'A pack that follows the deployment prefix',
    details: 'Instant download',
    delivery: 'https://example.test/prefix.zip',
    price: 0.5,
    category: 'Digital',
    image: ONE_PIXEL_PNG,
  });

  assert.equal(out.status, 200, JSON.stringify(out.body));
  const upload = calls.find((c) => c.url.includes('/storage/v1/object/'));
  assert.ok(upload.url.includes('/storage/v1/object/products_test/'), upload.url);
});

test('on mainnet (no prefix, no env var) the bucket stays "products"', async () => {
  delete process.env.SUPABASE_STORAGE_BUCKET;
  process.env.SUPABASE_TABLE_PREFIX = '';
  const { calls } = install();
  const mod = await import(`../api/products/create.js?fresh=${Date.now()}`);
  const create = mod.default;

  const out = await call(create, {
    name: 'Another pack',
    description: 'A pack of two stickers for the mainnet store',
    details: 'Instant download',
    delivery: 'https://example.test/stickers2.zip',
    price: 0.5,
    category: 'Digital',
    image: ONE_PIXEL_PNG,
  });

  assert.equal(out.status, 200, JSON.stringify(out.body));
  const upload = calls.find((c) => c.url.includes('/storage/v1/object/'));
  assert.ok(upload.url.includes('/storage/v1/object/products/'), upload.url);
});
