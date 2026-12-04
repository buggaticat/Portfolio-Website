// A reported value is either a number ("0.862", "1,425", "95.8%") or a description ("503
// tickers, minute bars, daily"). Only numbers get the accent of a result (.metric-value):
// a description set in bold accent reads like a link and outweighs the measured results.

const NUMBER = /^[+−-]?\d[\d,]*(\.\d+)?%?(\s*±\s*\d[\d,]*(\.\d+)?%?)?$/;

export function isNumber(value: string): boolean {
  return NUMBER.test(value.trim());
}

