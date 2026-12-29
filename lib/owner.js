// Who may list products. Loka sells its own products for now, so listing is
// limited to the owner's Pi username. The code stays, the door is just shut.
export async function readSetting(env, key) {
  const r = await fetch(
    `${env.url}/rest/v1/${env.P}app_settings?select=value&key=eq.${encodeURIComponent(key)}&limit=1`,
    { headers: { apikey: env.key, Authorization: `Bearer ${env.key}` } }
  );
  if (!r.ok) return '';
  const rows = await r.json().catch(() => []);
  return rows && rows[0] ? String(rows[0].value || '') : '';
}

/* Listing is owner-only, on both networks: Loka sells its own products and the
   seller payout flow is switched off for now. */
export function sellersOpen() {
  return false;
}

export async function isOwner(env, user) {
  if (sellersOpen()) return true;
  let raw = String(process.env.OWNER_USERNAMES || '').trim();
  if (!raw) raw = await readSetting(env, 'owner_username');
  if (!raw) raw = await readSetting(env, 'stats_username');
  const allowed = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const who = user && user.username ? String(user.username).trim().toLowerCase() : '';
  return !!who && allowed.includes(who);
}
