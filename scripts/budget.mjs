// @ts-check
// `pnpm budget`, after `astro build`: page weight per built page, checked against PLAN.md §7.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { budgets, checkBudgets, KB, measurePage } from './lib/page-weight.ts';

// The Vercel adapter copies every prerendered page and asset here.
const root = '.vercel/output/static';
if (!existsSync(root)) {
  console.error(`No build found at ${root}. Run \`pnpm build\` first.`);
  process.exit(1);
}

/** @type {Map<string, Uint8Array>} */
const files = new Map();
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = path.join(entry.parentPath, entry.name);
  files.set(`/${path.relative(root, file).split(path.sep).join('/')}`, readFileSync(file));
}

const decoder = new TextDecoder();
const pages = [...files.keys()]
  .filter((p) => p.endsWith('.html'))
  .map((p) =>
    measurePage(p.replace(/index\.html$/, '').replace(/\.html$/, ''), decoder.decode(files.get(p)), files),
  )
  .sort((a, b) => a.route.localeCompare(b.route));

/** @param {number} bytes */
const kb = (bytes) => (bytes / KB).toFixed(1);
const rows = [
  ['page', 'JS raw', 'JS gzip', 'total raw', 'total gzip', 'fonts', 'font kB'],
  ...pages.map((p) => [
    p.route,
    kb(p.js.raw),
    kb(p.js.gzip),
    kb(p.transfer.raw),
    kb(p.transfer.gzip),
    String(p.fontFiles.length),
    kb(p.fonts.raw),
  ]),
];
const widths = rows[0]?.map((_, i) => Math.max(...rows.map((r) => r[i]?.length ?? 0))) ?? [];
const line = (/** @type {string[]} */ r) =>
  r.map((cell, i) => (i === 0 ? cell.padEnd(widths[i] ?? 0) : cell.padStart(widths[i] ?? 0))).join('   ');

console.log(`Page weight of ${pages.length} built pages in ${root} (kB = 1000 bytes)\n`);
console.log(line(rows[0] ?? []));
for (const r of rows.slice(1)) console.log(line(r));
console.log(`
What is measured
  raw    bytes on disk.
  gzip   gzip -9 size, used as the transfer estimate. Vercel serves Brotli, usually a little
         smaller, so these are upper bounds. WOFF2 is already compressed and counts at raw size.
  total  HTML + CSS + JS + fonts. Images and KaTeX fonts are excluded.
  fonts  @font-face files the page may download. Counted conservatively: every style and weight
         is assumed used, and a unicode-range subset counts if any character in the page source
         falls in its range. KaTeX fonts are excluded.`);

for (const p of pages.filter((p) => p.unmeasured.length > 0)) {
  console.log(`\nNot measured on ${p.route} (missing from the build): ${p.unmeasured.join(', ')}`);
}

const failures = checkBudgets(pages);
/** @param {import('./lib/page-weight.ts').Budget} b @param {number} n */
const show = (b, n) => (b.unit === 'kB' ? `${kb(n)} kB` : `${n} ${b.unit}`);
console.log('\nBudgets (PLAN.md §7)');
for (const b of budgets) console.log(`  ${b.name}: at most ${show(b, b.max)}, ${b.scope}`);
if (failures.length === 0) {
  console.log('\nAll budgets pass.');
} else {
  console.log(`\n${failures.length} over budget:`);
  for (const f of failures) {
    const where = f.route.padEnd(widths[0] ?? 0);
    console.log(
      `  FAIL  ${where}  ${f.budget.name} is ${show(f.budget, f.value)}, budget ${show(f.budget, f.budget.max)}`,
    );
  }
  process.exitCode = 1;
}
