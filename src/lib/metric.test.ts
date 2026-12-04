import { describe, expect, it } from 'vitest';
import { best, isNumber } from './metric';

describe('isNumber', () => {
  it('accepts reported numbers', () => {
    for (const value of ['0.862', '1,425', '95.8%', '-0.3', '0.86 ± 0.01'])
      expect(isNumber(value)).toBe(true);
  });

  it('rejects descriptions, placeholders and blanks', () => {
    for (const value of ['503 tickers, minute bars, daily', '[TBD: score]', '', '0.5 (chance)']) {
      expect(isNumber(value)).toBe(false);
    }
  });
});

describe('best', () => {
  it('picks the largest number and skips cells that were not run', () => {
    expect(best(['0.757', '', '0.795', '0.764'])).toBe('0.795');
  });

  it('is undefined when no cell is a number', () => {
    expect(best(['', '[TBD]'])).toBeUndefined();
  });
});
