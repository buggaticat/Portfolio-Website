// @ts-check
// `pnpm resume:pdf`: prints /resume/ to a one-page A4 PDF under public/ (PLAN.md §3).
// Usage: node scripts/build-resume-pdf.mjs [--check] [baseUrl]
// Without a baseUrl it starts `astro dev` on a free 127.0.0.1 port and stops it afterwards.
// It refuses to write a PDF that runs past one page or shows an email address or a phone
// number. Rerun it after editing the profile or a project (notes/resume-pdf.md).
// --check (CI) writes nothing: it fails if the committed PDF was printed from other text.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { resumePdfPath } from '../src/lib/resume-pdf.ts';
import { findContactLeaks } from './lib/contact-leaks.ts';

const out = path.join('public', resumePdfPath);
// Chromium stamps every PDF with the time it was printed, so the PDF's bytes cannot show
// whether it is stale. This file holds a hash of the text and links it was printed from.
const fingerprintFile = 'scripts/resume-pdf.sha256';
const startupMs = 120_000;

/** @returns {Promise<number>} a TCP port that was free a moment ago */
function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      // A TCP listener always reports an AddressInfo object; only pipes report a string.
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

/** @param {import('node:child_process').ChildProcess} child */
function stop(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  // On Windows, kill() ends only the top process; taskkill /T also ends what astro started.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  else child.kill();
}

async function startDevServer() {
  const port = await freePort();
  const astroRoot = path.dirname(createRequire(import.meta.url).resolve('astro/package.json'));
  const child = spawn(
    process.execPath,
    [path.join(astroRoot, 'bin/astro.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(port)],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + startupMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`astro dev exited with code ${child.exitCode}`);
    const ready = await fetch(`${baseUrl}/resume/`).then(
      (r) => r.ok,
      () => false, // not listening yet
    );
    if (ready) return { baseUrl, child };
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  stop(child);
  throw new Error(`astro dev did not serve ${baseUrl}/resume/ within ${startupMs / 1000} s`);
}

/** @param {string} baseUrl */
async function printResume(baseUrl) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(30_000);
    const response = await page.goto(`${baseUrl}/resume/`, { waitUntil: 'load' });
    if (!response?.ok()) throw new Error(`${baseUrl}/resume/ responded ${response?.status()}`);
    // astro dev injects its toolbar into every page, and it would print.
    await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' });
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => document.fonts.ready);
    // Links within the site would point at the server printing the page, which may be
    // this temporary one. On paper they already read as plain text, so they lose the href.
    await page.evaluate(() => {
      for (const a of document.querySelectorAll('a')) {
        if (a.origin === window.location.origin) a.removeAttribute('href');
      }
    });

    // Hrefs of printed links become PDF links, so they are checked along with the text. Hidden
    // links (site header, footer, and the dev toolbar, which loads at a varying moment) don't print.
    // biome-ignore lint/performance/useDomNodeTextContent: rendered text under print media is what lands on paper; textContent would add hidden nodes and scripts
    const printed = await page.locator('body').innerText();
    const hrefs = await page
      .locator('a[href]')
      .evaluateAll((links) => links.filter((a) => a.checkVisibility()).map((a) => a.getAttribute('href')));
    const leaks = findContactLeaks([printed, ...hrefs].join('\n'));
    if (leaks.length > 0) throw new Error(`the resume shows private contact details: ${leaks.join(', ')}`);

    const pdf = await page.pdf({
      format: 'A4',
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
    // Every page object carries "/Type /Page"; the page tree carries "/Type /Pages".
    const pages =
      Buffer.from(pdf)
        .toString('latin1')
        .match(/\/Type\s*\/Page\b/g)?.length ?? 0;
    if (pages !== 1) throw new Error(`the resume prints on ${pages} pages instead of 1`);
    const fingerprint = createHash('sha256').update(JSON.stringify({ printed, hrefs })).digest('hex');
    return { pdf, fingerprint };
  } finally {
    await browser.close();
  }
}

/**
 * Write beside the target, then rename, so a failed run never leaves a half-written file.
 * @param {string} file
 * @param {Uint8Array | string} data
 */
async function writeAtomic(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, data);
  await rename(`${file}.tmp`, file);
}

const args = process.argv.slice(2);
const check = args.includes('--check');
let baseUrl = args.find((a) => a !== '--check');
/** @type {import('node:child_process').ChildProcess | undefined} */
let devServer;
try {
  if (!baseUrl) ({ baseUrl, child: devServer } = await startDevServer());
  const { pdf, fingerprint } = await printResume(baseUrl);
  if (check) {
    const committed = await readFile(fingerprintFile, 'utf8').then(
      (text) => text.trim(),
      () => 'missing',
    );
    if (committed !== fingerprint) {
      console.error(
        `${out} is stale: /resume/ now prints different text or links (${fingerprintFile}: ${committed}, ` +
          `now ${fingerprint}). Run \`pnpm resume:pdf\` and commit both files.`,
      );
      process.exitCode = 1;
    } else {
      console.log(`${out} matches /resume/: 1 A4 page, no email or phone number.`);
    }
  } else {
    await writeAtomic(out, pdf);
    await writeAtomic(fingerprintFile, `${fingerprint}\n`);
    console.log(`Wrote ${out}: 1 A4 page, ${(pdf.length / 1000).toFixed(1)} kB, no email or phone number.`);
  }
} finally {
  if (devServer) stop(devServer);
}
