#!/usr/bin/env node
/* i18n gate: fails the build when a language key, a placeholder or a hardcoded string is missing. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(new URL("..", import.meta.url).pathname);
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const errors = [];

/* 1) load dictionaries */
const sandbox = { window: {}, document: { readyState: "loading", addEventListener() {}, documentElement: {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, head: null, body: null }, localStorage: { getItem: () => null, setItem() {} }, console: { warn() {}, error() {} }, setTimeout, clearTimeout };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
try {
  vm.runInContext(read("i18n.js"), sandbox, { filename: "i18n.js" });
} catch (e) {
  errors.push(`i18n.js did not load: ${e.message}`);
}
const MSG = sandbox.Loka && sandbox.Loka.__messages;
if (!MSG) {
  errors.push("i18n.js did not expose Loka.__messages");
}
const ar = MSG?.ar || {};
const en = MSG?.en || {};
const arKeys = Object.keys(ar).sort();
const enKeys = Object.keys(en).sort();

/* 2) key parity + empty values + placeholder parity */
for (const k of arKeys) {
  if (!(k in en)) errors.push(`key only in ar: ${k}`);
  if (!String(ar[k] || "").trim()) errors.push(`empty ar value: ${k}`);
}
for (const k of enKeys) {
  if (!(k in ar)) errors.push(`key only in en: ${k}`);
  if (!String(en[k] || "").trim()) errors.push(`empty en value: ${k}`);
}
const ph = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
for (const k of arKeys) {
  if (k in en && ph(ar[k]) !== ph(en[k])) errors.push(`placeholder mismatch: ${k} (ar: ${ph(ar[k]) || "none"} / en: ${ph(en[k]) || "none"})`);
}

/* 3) no Arabic anywhere except i18n.js */
const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) walk(rel);
    else if (/\.(html|js|mjs|json|css)$/.test(entry.name)) files.push(rel);
  }
})(".");
const ARABIC = /[\u0600-\u06FF]/;
for (const f of files) {
  if (f === "i18n.js" || f.startsWith("scripts/")) continue;
  if (read(f).includes("i18n-allow-arabic")) continue;
  const lines = read(f).split("\n");
  lines.forEach((line, i) => {
    if (ARABIC.test(line)) errors.push(`${f}:${i + 1} Arabic text outside i18n.js: ${line.trim().slice(0, 70)}`);
  });
}

/* 4) every t("key") must exist */
const used = new Set();
for (const f of files) {
  if (f === "i18n.js" || f.startsWith("scripts/")) continue;
  const src = read(f);
  const hasAlias = /const KEYS=\{/.test(src);
  for (const m of src.matchAll(/\bt\(\s*["']([A-Za-z0-9_.]+)["']/g)) {
    const k = m[1];
    if (k.endsWith(".")) continue;                 // dynamic prefix, checked by its base keys
    if (hasAlias && !k.includes(".")) continue;    // local alias resolved through the KEYS map
    used.add(k);
  }
  for (const m of src.matchAll(/Loka\.count\(\s*["']([A-Za-z0-9_.]+)["']/g)) { used.add(m[1] + ".one"); used.add(m[1] + ".many"); }
  for (const m of src.matchAll(/Loka\.t\(\s*["']([A-Za-z0-9_.]+)["']/g)) used.add(m[1]);
  for (const m of src.matchAll(/data-i18n(?:-ph|-aria|-title)?=["']([A-Za-z0-9_.]+)["']/g)) used.add(m[1]);
}
for (const k of used) if (!(k in ar)) errors.push(`unknown key used in code: ${k}`);

/* 5) no loose text nodes in HTML (every visible string must come from a key) */
const BRAND = /^(LOKA|Pi|LOKA\s*—.*|©.*|\d[\d.,\s:/×·—\-+%()]*|—|★|☆|🛍️|🛒.*|\.|:|·|×|،)$/;
for (const f of files.filter((x) => x.endsWith(".html"))) {
  const src = read(f)
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .split("\n").filter((line) => !line.includes('rel="icon"')).join("\n");
  const stack = [];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
  let m;
  while ((m = re.exec(src))) {
    if (m[0].startsWith("<!--")) continue;
    if (m[1]) { stack.pop(); continue; }
    if (m[2]) {
      const attrs = m[3] || "";
      const skip = /data-i18n=|data-i18n-ph=|translate="no"|data-i18n-skip/.test(attrs) || ["script", "style"].includes(m[2]);
      stack.push({ tag: m[2], skip: skip || (stack.length ? stack[stack.length - 1].skip : false), self: /\/$/.test(attrs) });
      if (/\/$/.test(attrs)) stack.pop();
      continue;
    }
    const text = (m[4] || "").trim();
    if (!text) continue;
    const inSkipped = stack.length && stack[stack.length - 1].skip;
    if (inSkipped) continue;
    if (!/[A-Za-z\u0600-\u06FF]/.test(text)) continue;
    if (BRAND.test(text)) continue;
    errors.push(`${f} loose text (needs data-i18n): ${text.slice(0, 70)}`);
  }
}

if (errors.length) {
  console.error(`i18n check failed with ${errors.length} problem(s):`);
  for (const e of errors.slice(0, 200)) console.error(" - " + e);
  process.exit(1);
}
console.log(`i18n check passed: ${arKeys.length} keys, ar/en in sync.`);
