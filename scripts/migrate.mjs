/* Prints the migration files with the table prefix filled in, in order.
   There is no database connection string in this repo on purpose: the SQL goes
   through the Supabase SQL editor.

     node scripts/migrate.mjs test_ > /tmp/testnet.sql     # testnet tables
     node scripts/migrate.mjs ''      > /tmp/mainnet.sql    # mainnet tables

   Everything is safe to run twice. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const prefix = process.argv[2] === undefined ? 'test_' : process.argv[2];
if (!/^([a-z_]+_)?$/.test(prefix)) {
  console.error('prefix must be empty or lowercase letters and underscores ending in "_"');
  process.exit(1);
}

const dir = 'migrations';
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const parts = files.map((f) => {
  const sql = readFileSync(join(dir, f), 'utf8');
  return `-- ===== ${f} (prefix: ${prefix || '(none)'}) =====\n${sql.split('{{prefix}}').join(prefix)}`;
});
process.stdout.write(parts.join('\n\n') + '\n');
console.error(`${files.length} migration files, prefix "${prefix || '(none)'}"`);
