import { describe, expect, it } from 'vitest';
import { checkBudgets, measurePage, type PageWeight, parseUnicodeRange } from './page-weight.ts';

const encode = (s: string) => new TextEncoder().encode(s);
const site = (files: Record<string, string>) =>
  new Map(Object.entries(files).map(([path, text]) => [path, encode(text)]));

const face = (file: string, style: string, range: string) =>
  `@font-face{font-family:"Serif";font-style:${style};src:url(/_astro/${file})format("woff2");unicode-range:${range}}`;
const fontCss = [
  face('latin-normal.woff2', 'normal', 'U+0000-00FF,U+2000-206F'),
  face('latin-italic.woff2', 'italic', 'U+0000-00FF,U+2000-206F'),
  face('cyrillic-normal.woff2', 'normal', 'U+0400-045F'),
  '@font-face{font-family:KaTeX_Main;src:url(/_astro/KaTeX_Main.woff2)format("woff2")}',
].join('');
const fontFiles = {
  '/_astro/site.css': fontCss,
  '/_astro/latin-normal.woff2': 'n'.repeat(100),
  '/_astro/latin-italic.woff2': 'i'.repeat(200),
  '/_astro/cyrillic-normal.woff2': 'c'.repeat(400),
  '/_astro/KaTeX_Main.woff2': 'k'.repeat(800),
};
const pageWith = (body: string) =>
  `<html><head><link rel="stylesheet" href="/_astro/site.css"></head><body>${body}</body></html>`;

describe('measurePage', () => {
  it('sums external scripts, what they import, and inline scripts, but not JSON data', () => {
    const files = site({
      '/_astro/island.js': 'import{a}from"./chunk.js";a()',
      '/_astro/chunk.js': 'export const a=()=>1;',
    });
    const inline = 'console.log(1)';
    const html = `<script type="module" src="/_astro/island.js"></script><script>${inline}</script><script type="application/ld+json">{"a":1}</script>`;
    const page = measurePage('/', html, files);
    expect(page.js.raw).toBe(
      'import{a}from"./chunk.js";a()'.length + 'export const a=()=>1;'.length + inline.length,
    );
    expect(page.transfer.raw).toBe(encode(html).length + page.js.raw - inline.length);
    expect(page.unmeasured).toEqual([]);
  });

  it('reports a zero-JS page as zero JS', () => {
    expect(measurePage('/', pageWith('<p>Hi</p>'), site(fontFiles)).js).toEqual({ raw: 0, gzip: 0 });
  });

  it('counts only font subsets whose unicode-range the page text touches, in every style', () => {
    const page = measurePage('/', pageWith('<p>Model card – 0.86 AUROC</p>'), site(fontFiles));
    expect(page.fontFiles).toEqual(['/_astro/latin-italic.woff2', '/_astro/latin-normal.woff2']);
    expect(page.fonts.raw).toBe(300);
  });

  it('pulls in a subset for a character written as an entity', () => {
    const page = measurePage('/', pageWith('<p>&#x416;</p>'), site(fontFiles));
    expect(page.fontFiles).toContain('/_astro/cyrillic-normal.woff2');
  });

  it('leaves KaTeX fonts out of the font count', () => {
    const page = measurePage('/blog/x/', pageWith('<p>x</p>'), site(fontFiles));
    expect(page.fontFiles).not.toContain('/_astro/KaTeX_Main.woff2');
  });

  it('lists references it cannot measure instead of counting them as zero silently', () => {
    const html =
      '<link rel="stylesheet" href="https://fonts.example.com/a.css"><script src="/gone.js"></script>';
    expect(measurePage('/', html, site({})).unmeasured).toEqual([
      '/gone.js',
      'https://fonts.example.com/a.css',
    ]);
  });

  it('resolves relative references against the page and the stylesheet', () => {
    const files = site({
      '/blog/post.css': '@import "./more.css";',
      '/blog/more.css': '@font-face{font-family:A;src:url(./a.woff2)}',
      '/blog/a.woff2': 'a',
    });
    const page = measurePage('/blog/', '<link rel=stylesheet href=post.css>', files);
    expect(page.fontFiles).toEqual(['/blog/a.woff2']);
    expect(page.unmeasured).toEqual([]);
  });
});

describe('parseUnicodeRange', () => {
  it('reads single points, ranges and wildcards', () => {
    expect(parseUnicodeRange('U+131, U+0000-00FF, U+4??')).toEqual([
      [0x131, 0x131],
      [0x0, 0xff],
      [0x400, 0x4ff],
    ]);
  });
});

describe('checkBudgets', () => {
  const page = (route: string, overrides: Partial<PageWeight>): PageWeight => ({
    route,
    js: { raw: 0, gzip: 0 },
    fontFiles: [],
    fonts: { raw: 0, gzip: 0 },
    transfer: { raw: 0, gzip: 0 },
    unmeasured: [],
    ...overrides,
  });

  it('passes pages within budget', () => {
    expect(checkBudgets([page('/', { js: { raw: 40_000, gzip: 15_000 } })])).toEqual([]);
  });

  it('applies the JS budget to the home page only', () => {
    const heavy = { js: { raw: 90_000, gzip: 30_000 } };
    const failures = checkBudgets([page('/', heavy), page('/blog/x/', heavy)]);
    expect(failures.map((f) => [f.route, f.budget.name, f.value])).toEqual([['/', 'JS, gzip', 30_000]]);
  });

  it('applies the font budgets to every page', () => {
    const fonts = { fontFiles: ['a', 'b', 'c', 'd', 'e'], fonts: { raw: 120_000, gzip: 120_000 } };
    const failures = checkBudgets([page('/about/', fonts)]);
    expect(failures.map((f) => f.budget.name)).toEqual(['font files', 'font bytes']);
  });
});
