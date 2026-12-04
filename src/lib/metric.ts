// A reported value is either a number ("0.862", "1,425", "95.8%") or a description ("503
// tickers, minute bars, daily"). Only numbers get the accent of a result (.metric-value):
// a description set in bold accent reads like a link and outweighs the measured results.

const NUMBER = /^[+−-]?\d[\d,]*(\.\d+)?%?(\s*±\s*\d[\d,]*(\.\d+)?%?)?$/;

export function isNumber(value: string): boolean {
  return NUMBER.test(value.trim());
}

/**
 * The largest number in a column of reported values, or undefined when none is a number.
 * Blank and non-numeric cells are skipped. Larger is better for every score the site
 * reports (AUROC, accuracy, F1); a loss column would need its own rule.
 */
export function best(values: readonly string[]): string | undefined {
  const parse = (v: string) => Number.parseFloat(v.replace(/[,%]/g, '').replace('−', '-'));
  const numbers = values.filter(isNumber);
  return numbers.length === 0 ? undefined : numbers.reduce((a, b) => (parse(b) > parse(a) ? b : a));
}
