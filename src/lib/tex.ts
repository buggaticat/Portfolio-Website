// Build-time LaTeX → HTML for the Math and Equation MDX components. No KaTeX JS reaches the browser.
import katex from 'katex';

/**
 * KaTeX HTML for a `tex` prop. A formula that does not parse renders as its source in a
 * `.katex-error` span (styled to stand out) so one typo cannot fail the whole site build.
 * `tex` can be missing: Keystatic saves `<Math />` when a component is inserted but never filled in.
 */
export function renderTex(tex: string | undefined, displayMode: boolean): string {
  if (!tex?.trim()) {
    console.warn('Math/Equation component has an empty tex prop');
    return '<span class="katex-error" title="Empty formula">empty formula</span>';
  }
  const html = katex.renderToString(tex, { displayMode, throwOnError: false, errorColor: 'currentColor' });
  if (html.includes('class="katex-error"')) console.warn(`KaTeX could not parse formula: ${tex}`);
  return html;
}
