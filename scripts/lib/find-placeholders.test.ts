import { describe, expect, it } from 'vitest';
import { findPlaceholders } from './find-placeholders.ts';

describe('findPlaceholders', () => {
  it('finds nothing in finished content', () => {
    expect(findPlaceholders('title: Noima\nwhen: May 2026\n')).toEqual([]);
  });

  it('reports each marker with its line and the trimmed line text', () => {
    const source = 'title: Noima\n  when: "[TBD: month] 2026"\noutcome: "Build Week [TBD]"\n';
    expect(findPlaceholders(source)).toEqual([
      { line: 2, text: 'when: "[TBD: month] 2026"' },
      { line: 3, text: 'outcome: "Build Week [TBD]"' },
    ]);
  });

  it('continues the text to the end of a marker that wraps onto the next line', () => {
    const source = 'method: >-\n  scores the attempt. [TBD: team size and\n  your part]\nnext: []\n';
    expect(findPlaceholders(source)).toEqual([
      { line: 2, text: 'scores the attempt. [TBD: team size and your part]' },
    ]);
  });

  it('counts Windows line endings correctly', () => {
    expect(findPlaceholders('a\r\nb [TBD]\r\n')).toEqual([{ line: 2, text: 'b [TBD]' }]);
  });
});
