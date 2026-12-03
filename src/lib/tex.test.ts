import { describe, expect, it, vi } from 'vitest';
import { renderTex } from './tex';

describe('renderTex', () => {
  it('renders inline maths with MathML for screen readers', () => {
    const html = renderTex(String.raw`\hat{y}_i`, false);
    expect(html).toContain('class="katex"');
    expect(html).toContain('<math');
    expect(html).not.toContain('katex-display');
  });

  it('renders display maths as a block', () => {
    expect(renderTex(String.raw`\sum_{i=1}^n x_i`, true)).toContain('katex-display');
  });

  it('shows a formula that does not parse as visible source, without throwing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = renderTex(String.raw`\frac{1}{`, false);
    expect(html).toContain('katex-error');
    expect(html).toContain(String.raw`\frac{1}{`);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('marks a missing formula instead of rendering nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(renderTex(undefined, false)).toContain('empty formula');
    expect(renderTex('  ', true)).toContain('empty formula');
    warn.mockRestore();
  });
});
