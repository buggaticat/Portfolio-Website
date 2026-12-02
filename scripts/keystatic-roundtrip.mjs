// Checks that saving a post in the Keystatic editor keeps LaTeX intact (PLAN.md §4).
// Drives /keystatic against a running dev server: edits the summary, inserts one Math and one
// Equation, saves, prints the git diff, checks every tex prop, then restores the original file.
// Usage: node scripts/keystatic-roundtrip.mjs [baseUrl] [slug]
import { execFileSync } from 'node:child_process';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const baseUrl = process.argv[2] ?? 'http://localhost:4321';
const slug = process.argv[3] ?? 'what-auroc-does-and-doesnt-tell-you';
const file = `src/content/posts/${slug}.mdx`;

// Characters that LaTeX needs and serializers like to escape: _ ^ \ { } & " < and a newline.
const inlineTex = String.raw`\hat{y}_i = \sigma(w^\top x_i)`;
const displayTex = `${String.raw`\begin{aligned} a &= b_1 \\`}\n${String.raw`c &= \text{"d"} < e \end{aligned}`}`;

const texProps = (mdx) => [...mdx.matchAll(/tex="([^"]*)"/g)].map((m) => m[1]);
const count = (mdx, name) => mdx.split(`<${name}`).length - 1;
// What MDX does to a JSX attribute string when it parses it.
const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&');

async function restore(original) {
  await writeFile(`${file}.tmp`, original);
  await rename(`${file}.tmp`, file);
}

async function editInBrowser() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(60_000);
    // 'load', not 'networkidle': Vite's dev websocket keeps the network busy.
    await page.goto(`${baseUrl}/keystatic/collection/posts/item/${slug}`, { waitUntil: 'load' });
    const editor = page.locator('[contenteditable="true"]').first();
    await editor.waitFor();
    console.log(`editor shows ${await page.locator('[data-component="Math"]').count()} Math chips`);

    const summary = page.getByLabel('Summary (shown in the post list)');
    await summary.click();
    await summary.press('Control+End');
    await summary.pressSequentially(' Edited.');

    const insertMenu = page.locator('button[aria-haspopup="true"]:not([aria-label])');
    const fillDialog = async (tex) => {
      const dialog = page.getByRole('dialog').last();
      await dialog.getByRole('textbox').fill(tex);
      await dialog.getByRole('button', { name: 'Done' }).click();
    };

    // Inline: a new chip is inserted empty; fill it through its popover's edit (pencil) button.
    await editor.getByText('So 0.86 means').click();
    await page.keyboard.press('End');
    await page.keyboard.type(' Test: ');
    await insertMenu.click();
    await page.getByRole('menuitem', { name: 'Math (inline)' }).click();
    await page.locator('[data-component="Math"]').last().click();
    await page.getByRole('dialog').getByRole('button').first().click();
    await fillDialog(inlineTex);

    // Display: a new block after that paragraph, filled through its Edit button.
    await editor.getByText('So 0.86 means').click();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await insertMenu.click();
    await page.getByRole('menuitem', { name: 'Equation (display)' }).click();
    await page.getByRole('button', { name: 'Edit', exact: true }).last().click();
    await fillDialog(displayTex);

    const saved = page.waitForResponse((r) => r.url().includes('/api/keystatic/update'));
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    const response = await saved;
    if (!response.ok()) throw new Error(`Keystatic save failed with HTTP ${response.status()}`);
  } finally {
    await browser.close();
  }
}

const original = await readFile(file, 'utf8');
let failures = [];
try {
  await editInBrowser();
  const saved = await readFile(file, 'utf8');
  console.log(execFileSync('git', ['diff', '--no-color', '--', file], { encoding: 'utf8' }));

  const before = texProps(original);
  const after = texProps(saved);
  failures = [
    ...before
      .filter((tex, i) => after[i] !== tex)
      .map((tex) => `existing tex changed or moved: ${JSON.stringify(tex)}`),
    ...(count(saved, 'Math') === count(original, 'Math') + 1 ? [] : ['expected exactly one new <Math>']),
    ...(count(saved, 'Equation') === count(original, 'Equation') + 1
      ? []
      : ['expected exactly one new <Equation>']),
    ...[inlineTex, displayTex]
      .filter((tex) => !after.map(decode).includes(tex))
      .map((tex) => `inserted tex not stored losslessly: ${JSON.stringify(tex)}`),
  ];
} finally {
  await restore(original);
}

if (failures.length > 0) {
  console.error(`round-trip broke LaTeX:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(
  `round-trip ok: existing tex props byte-identical, inserted tex decodes losslessly (${file} restored)`,
);
