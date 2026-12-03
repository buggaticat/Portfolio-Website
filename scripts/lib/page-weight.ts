// Pure page-weight measurement for the built site (PLAN.md §7). No file access:
// the caller passes the built files as a map keyed by URL path ("/_astro/x.css").
import { gzipSync } from 'node:zlib';

export type SiteFiles = ReadonlyMap<string, Uint8Array>;

/** `gzip` approximates transfer size. Vercel serves Brotli, which is usually smaller. */
export type Bytes = { raw: number; gzip: number };

export type PageWeight = {
  route: string;
  /** External JS files (with everything they import) plus inline scripts. */
  js: Bytes;
  /** URL paths of the fonts this page may download (see `mayLoad`). KaTeX fonts excluded. */
  fontFiles: string[];
  fonts: Bytes;
  /** HTML + CSS + JS + fonts. Images and KaTeX fonts are excluded. */
  transfer: Bytes;
  /** Referenced files missing from the build (external URLs, broken links), so not counted. */
  unmeasured: string[];
};

export type Budget = {
  name: string;
  /** Inclusive upper bound, in the unit `measure` returns (bytes or a count). */
  max: number;
  unit: 'kB' | 'files';
  scope: 'home page' | 'every page';
  measure: (page: PageWeight) => number;
};

export type BudgetFailure = { route: string; budget: Budget; value: number };

export const KB = 1000;

/** PLAN.md §7. JS and transfer budgets are set for the home page only. */
export const budgets: Budget[] = [
  { name: 'JS, gzip', max: 15 * KB, unit: 'kB', scope: 'home page', measure: (p) => p.js.gzip },
  {
    name: 'transfer excl. images, gzip',
    max: 150 * KB,
    unit: 'kB',
    scope: 'home page',
    measure: (p) => p.transfer.gzip,
  },
  { name: 'font files', max: 4, unit: 'files', scope: 'every page', measure: (p) => p.fontFiles.length },
  { name: 'font bytes', max: 100 * KB, unit: 'kB', scope: 'every page', measure: (p) => p.fonts.raw },
];

export function checkBudgets(pages: PageWeight[], rules: Budget[] = budgets): BudgetFailure[] {
  return pages.flatMap((page) =>
    rules
      .filter(
        (budget) =>
          (budget.scope === 'every page' || page.route === '/') && budget.measure(page) > budget.max,
      )
      .map((budget) => ({ route: page.route, budget, value: budget.measure(page) })),
  );
}

const ORIGIN = 'https://site.invalid';
const TAG = /<(link|script|astro-island)\b([^>]*)>/gi;
const ATTR = /([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const INLINE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const INLINE_STYLE = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const CSS_IMPORT = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/g;
const FONT_FACE = /@font-face\s*\{([^}]*)\}/g;
const JS_IMPORT = /\b(?:import|from)\s*\(?\s*["']([^"']+)["']/g;
const JS_TYPES = new Set(['', 'module', 'text/javascript', 'application/javascript']);
const SCRIPT_URL_ATTRS = ['src', 'component-url', 'renderer-url', 'before-hydration-url'];

/** `route` is the page's URL path; relative references resolve against it. */
export function measurePage(route: string, html: string, files: SiteFiles): PageWeight {
  const css = new Set<string>();
  const js = new Set<string>();
  const unmeasured = new Set<string>();
  const stylesheets: Array<{ text: string; base: string }> = [];
  const inlineJs: Uint8Array[] = [];
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const read = (path: string) => files.get(path) ?? new Uint8Array();

  // URL path of a same-site file in the build, or undefined for anything that can't be counted.
  const resolve = (ref: string, base: string): string | undefined => {
    if (ref.startsWith('data:')) return undefined;
    const url = new URL(ref, new URL(base, ORIGIN));
    const path = decodeURI(url.pathname);
    if (url.origin === ORIGIN && files.has(path)) return path;
    unmeasured.add(ref);
    return undefined;
  };

  const readCss = (text: string, base: string) => {
    stylesheets.push({ text, base });
    for (const [, ref = ''] of text.matchAll(CSS_IMPORT)) addCss(ref, base);
  };
  const addCss = (ref: string, base: string) => {
    const path = resolve(ref, base);
    if (!path || css.has(path)) return;
    css.add(path);
    readCss(decoder.decode(read(path)), path);
  };
  // Follows dynamic imports too: a lazily loaded chunk still counts against the page.
  const addJs = (ref: string, base: string) => {
    const path = resolve(ref, base);
    if (!path || js.has(path)) return;
    js.add(path);
    for (const [, spec = ''] of decoder.decode(read(path)).matchAll(JS_IMPORT)) {
      if (spec.startsWith('.') || spec.startsWith('/')) addJs(spec, path);
    }
  };

  const fontFiles = new Set<string>();
  for (const [, tagName = '', attrText = ''] of html.matchAll(TAG)) {
    const tag = tagName.toLowerCase();
    const attrs = parseAttributes(attrText);
    const href = attrs.get('href');
    if (tag === 'link' && href) {
      const rel = (attrs.get('rel') ?? '').toLowerCase().split(/\s+/);
      const preload = rel.includes('preload') ? attrs.get('as') : undefined;
      if (rel.includes('stylesheet') || preload === 'style') addCss(href, route);
      if (rel.includes('modulepreload') || preload === 'script') addJs(href, route);
      if (preload === 'font') {
        const path = resolve(href, route);
        if (path) fontFiles.add(path);
      }
    } else if (tag !== 'link') {
      for (const name of SCRIPT_URL_ATTRS) {
        const ref = attrs.get(name);
        if (ref) addJs(ref, route);
      }
    }
  }
  for (const [, attrText = '', body = ''] of html.matchAll(INLINE_SCRIPT)) {
    const attrs = parseAttributes(attrText);
    if (!attrs.has('src') && JS_TYPES.has(attrs.get('type') ?? '')) inlineJs.push(encoder.encode(body));
  }
  for (const [, body = ''] of html.matchAll(INLINE_STYLE)) readCss(body, route);

  const codePoints = textCodePoints([html, ...stylesheets.map((s) => s.text)]);
  for (const { text, base } of stylesheets) {
    for (const face of parseFontFaces(text)) {
      if (/^katex/i.test(face.family) || !mayLoad(face, codePoints)) continue;
      const path = resolve(face.src, base);
      if (path) fontFiles.add(path);
    }
  }

  const jsFiles = sum([...js].map((p) => size(read(p))));
  const fonts = sum([...fontFiles].map((p) => size(read(p))));
  return {
    route,
    js: sum([jsFiles, ...inlineJs.map(size)]),
    fontFiles: [...fontFiles].sort(),
    fonts,
    // Inline scripts and styles are already inside the HTML bytes.
    transfer: sum([size(encoder.encode(html)), ...[...css].map((p) => size(read(p))), jsFiles, fonts]),
    unmeasured: [...unmeasured].sort(),
  };
}

export type FontFace = { family: string; src: string; ranges: Array<[number, number]> | undefined };

/**
 * Whether a browser might download this face for the page. Counting is deliberately
 * conservative (it may overcount, never undercount) because a static build cannot know
 * computed styles:
 * - every style and weight is assumed used, so an italic face counts even with no italics;
 * - the text checked is the whole HTML and CSS source (tags, attributes, scripts), not just
 *   rendered text, so a character anywhere in the file pulls in the subset that covers it.
 * The one thing trusted is unicode-range: a subset whose range matches no character in the
 * page is never fetched, which is the point of subsetting.
 */
export function mayLoad(face: Pick<FontFace, 'ranges'>, codePoints: ReadonlySet<number>): boolean {
  if (!face.ranges) return true;
  for (const cp of codePoints) {
    if (face.ranges.some(([lo, hi]) => cp >= lo && cp <= hi)) return true;
  }
  return false;
}

export function parseUnicodeRange(value: string): Array<[number, number]> {
  return value.split(',').map((part) => {
    const [lo = '', hi] = part.trim().replace(/^U\+/i, '').split('-');
    if (hi !== undefined) return [Number.parseInt(lo, 16), Number.parseInt(hi, 16)];
    // A wildcard like "4??" means 400-4FF.
    return [Number.parseInt(lo.replaceAll('?', '0'), 16), Number.parseInt(lo.replaceAll('?', 'F'), 16)];
  });
}

function parseFontFaces(css: string): FontFace[] {
  return [...css.matchAll(FONT_FACE)].flatMap(([, body = '']) => {
    const descriptor = (name: string) => new RegExp(`(?:^|;)\\s*${name}\\s*:([^;]+)`, 'i').exec(body)?.[1];
    // Browsers fetch the first url() whose format they support; every format here is WOFF2.
    const src = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(descriptor('src') ?? '')?.[1];
    if (!src) return [];
    const family = (descriptor('font-family') ?? '').trim().replace(/^["']|["']$/g, '');
    const range = descriptor('unicode-range');
    return [{ family, src, ranges: range ? parseUnicodeRange(range) : undefined }];
  });
}

function textCodePoints(texts: string[]): Set<number> {
  const points = new Set<number>();
  for (const text of texts) {
    const decoded = text.replace(/&#(x[\da-f]+|\d+);/gi, (_, n: string) =>
      String.fromCodePoint(/^x/i.test(n) ? Number.parseInt(n.slice(1), 16) : Number(n)),
    );
    for (const ch of decoded) points.add(ch.codePointAt(0) ?? 0);
  }
  return points;
}

function parseAttributes(text: string): Map<string, string> {
  const attrs = new Map<string, string>();
  for (const [, name = '', dq, sq, bare] of text.matchAll(ATTR)) {
    attrs.set(name.toLowerCase(), dq ?? sq ?? bare ?? '');
  }
  return attrs;
}

/** Already-compressed files (WOFF2) are sent as-is, so their transfer size is their raw size. */
function size(data: Uint8Array): Bytes {
  return { raw: data.length, gzip: Math.min(data.length, gzipSync(data, { level: 9 }).length) };
}

function sum(sizes: Bytes[]): Bytes {
  return sizes.reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip }), { raw: 0, gzip: 0 });
}
