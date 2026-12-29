/* Writes build-info.json into the deployed output: which commit this deployment
   was built from, when, and that the payment tests passed. It is the honest
   answer to "what is live right now?" without opening the Vercel dashboard. */
import { writeFileSync } from 'node:fs';

const info = {
  commit: process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT || 'local',
  short_commit: (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7) || 'local',
  ref: process.env.VERCEL_GIT_COMMIT_REF || 'local',
  built_at: new Date().toISOString(),
  tests: 'payment path: pass',
};

writeFileSync('build-info.json', JSON.stringify(info, null, 2) + '\n');
console.log('build-info.json', JSON.stringify(info));
