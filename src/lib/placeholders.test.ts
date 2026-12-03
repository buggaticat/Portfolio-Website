import { describe, expect, it } from 'vitest';
import { paragraphs, splitPlaceholders } from './placeholders';

describe('splitPlaceholders', () => {
  it('returns plain text untouched', () => {
    expect(splitPlaceholders('AUROC 0.86')).toEqual([{ kind: 'text', value: 'AUROC 0.86' }]);
  });

  it('marks every TBD span', () => {
    expect(splitPlaceholders('Split: [TBD: sizes], held out: [TBD]')).toEqual([
      { kind: 'text', value: 'Split: ' },
      { kind: 'tbd', value: '[TBD: sizes]' },
      { kind: 'text', value: ', held out: ' },
      { kind: 'tbd', value: '[TBD]' },
    ]);
  });
});

describe('paragraphs', () => {
  it('splits on blank lines and drops empties', () => {
    expect(paragraphs('one\nline\n\n\ntwo\n')).toEqual(['one\nline', 'two']);
  });
});
