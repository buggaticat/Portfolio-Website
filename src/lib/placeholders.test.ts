import { describe, expect, it } from 'vitest';
import { blocks, isMeasured, leadSentence, splitInline, splitPlaceholders } from './placeholders';

describe('splitInline', () => {
  it('turns same-site and https links into link parts, keeping placeholders around them', () => {
    expect(splitInline('My [detector](/projects/deepfake/) and [repo](https://github.com/x) [TBD]')).toEqual([
      { kind: 'text', value: 'My ' },
      { kind: 'link', value: 'detector', href: '/projects/deepfake/' },
      { kind: 'text', value: ' and ' },
      { kind: 'link', value: 'repo', href: 'https://github.com/x' },
      { kind: 'text', value: ' ' },
      { kind: 'tbd', value: '[TBD]' },
    ]);
  });

  it('leaves other targets as plain text', () => {
    const text = 'see [this](javascript:alert(1)) or [that](projects/x)';
    expect(splitInline(text)).toEqual([{ kind: 'text', value: text }]);
  });
});

describe('isMeasured', () => {
  it('accepts a value with no placeholder, numeric or not', () => {
    expect(isMeasured('0.862')).toBe(true);
    expect(isMeasured('503 tickers, minute bars, daily')).toBe(true);
  });

  it('rejects a value that is or contains a placeholder', () => {
    expect(isMeasured('[TBD]')).toBe(false);
    expect(isMeasured('0.8 [TBD: confirm]')).toBe(false);
  });
});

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
describe('splitInline: code', () => {
  it('sets backtick spans as code and keeps placeholders', () => {
    expect(splitInline('Embeds with `text-embedding-3-large`; reranker [TBD].')).toEqual([
      { kind: 'text', value: 'Embeds with ' },
      { kind: 'code', value: 'text-embedding-3-large' },
      { kind: 'text', value: '; reranker ' },
      { kind: 'tbd', value: '[TBD]' },
      { kind: 'text', value: '.' },
    ]);
  });

  it('leaves an unpaired backtick as text', () => {
    expect(splitInline('a ` b')).toEqual([{ kind: 'text', value: 'a ` b' }]);
  });

  it('sets code beside a link and leaves link text as written', () => {
    expect(splitInline('Run `python -m cli eval`, see [`cli`](/projects/rag/).')).toEqual([
      { kind: 'text', value: 'Run ' },
      { kind: 'code', value: 'python -m cli eval' },
      { kind: 'text', value: ', see ' },
      { kind: 'link', value: '`cli`', href: '/projects/rag/' },
      { kind: 'text', value: '.' },
    ]);
  });
});

describe('blocks', () => {
  it('splits on blank lines and drops empties', () => {
    expect(blocks('one\nline\n\n\ntwo\n')).toEqual([
      { kind: 'paragraph', text: 'one\nline' },
      { kind: 'paragraph', text: 'two' },
    ]);
  });

  it('reads a block of "- " lines as a list', () => {
    expect(blocks('Splits:\n\n- Train: 49,999\n- Test: 10,000')).toEqual([
      { kind: 'paragraph', text: 'Splits:' },
      { kind: 'list', items: ['Train: 49,999', 'Test: 10,000'] },
    ]);
  });

  it('keeps a paragraph that only starts with a dash', () => {
    expect(blocks('- one\nnot an item')).toEqual([{ kind: 'paragraph', text: '- one\nnot an item' }]);
  });
});

describe('leadSentence', () => {
  it('splits off the first sentence', () => {
    expect(leadSentence('No results yet. The harness exists.')).toEqual({
      lead: 'No results yet.',
      rest: 'The harness exists.',
    });
  });

  it('leaves a single sentence whole', () => {
    expect(leadSentence('Report AUROC per generator.')).toEqual({
      lead: 'Report AUROC per generator.',
      rest: '',
    });
  });

  it('does not end a sentence at an abbreviation', () => {
    expect(leadSentence('[TBD: e.g. depends on rate limits]').rest).toBe('');
  });
});
