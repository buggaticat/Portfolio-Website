import { describe, expect, it } from 'vitest';
import { isNumber } from './metric';

describe('isNumber', () => {
  it('accepts reported numbers', () => {
    for (const value of ['0.862', '1,425', '95.8%', '-0.3', '0.86 ± 0.01']) expect(isNumber(value)).toBe(true);
  });

  it('rejects descriptions, placeholders and blanks', () => {
    for (const value of ['503 tickers, minute bars, daily', '[TBD: score]', '', '0.5 (chance)']) {
      expect(isNumber(value)).toBe(false);
    }
  });
});

