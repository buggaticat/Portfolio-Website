// Guards the colour tokens when a palette is swapped: the two dark blocks must match, and
// every text colour must meet WCAG 2.2 AA on the backgrounds it is drawn on.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

/** Hex colour tokens declared in the first block after `selector`. */
function colors(selector: string): Map<string, string> {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`selector "${selector}" not found in tokens.css`);
  const block = css.slice(start, css.indexOf('}', start));
  const tokens = new Map<string, string>();
  for (const [, name, value] of block.matchAll(/(--color-[\w-]+):\s*(#[0-9a-f]{6});/gi)) {
    if (name && value) tokens.set(name, value);
  }
  return tokens;
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const light = colors(':root {');
const dark = colors(':root:not([data-theme="light"]) {');

it('declares the same dark palette for the media query and data-theme="dark"', () => {
  expect(colors(':root[data-theme="dark"] {')).toEqual(dark);
});

// [foreground, background, minimum ratio]: 4.5 for text, 3 for the focus outline.
const pairs = [
  ['--color-text', '--color-bg', 4.5],
  ['--color-muted', '--color-bg', 4.5],
  ['--color-accent', '--color-bg', 4.5],
  ['--color-accent-hover', '--color-bg', 4.5],
  ['--color-text', '--color-surface', 4.5],
  ['--color-muted', '--color-surface', 4.5],
  ['--color-accent', '--color-surface', 4.5],
  ['--color-text', '--color-cell-shade', 4.5], // correct cells of a confusion matrix
  ['--color-muted', '--color-cell-shade', 4.5],
  ['--color-text', '--color-placeholder-bg', 4.5],
  ['--color-focus', '--color-bg', 3],
] as const;

for (const [name, palette] of [
  ['light', new Map([...light])],
  ['dark', new Map([...light, ...dark])],
] as const) {
  describe(`${name} palette`, () => {
    for (const [fg, bg, min] of pairs) {
      it(`${fg} on ${bg} is at least ${min}:1`, () => {
        const [a, b] = [palette.get(fg), palette.get(bg)];
        if (!a || !b) throw new Error(`${fg} or ${bg} has no hex value in tokens.css`);
        expect(contrast(a, b)).toBeGreaterThanOrEqual(min);
      });
    }
  });
}
