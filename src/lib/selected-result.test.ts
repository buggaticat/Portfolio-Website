import { describe, expect, it } from 'vitest';
import { selectResult } from './selected-result';

const heldOut = 'Held-out generators';
const row = (metric: string, value: string, testSet = heldOut) => ({ metric, value, testSet, baseline: '' });
const project = (slug: string, featured: boolean, evaluation: ReturnType<typeof row>[]) => ({
  slug,
  title: slug,
  featured,
  evaluation,
});

describe('selectResult', () => {
  it('picks the first featured project that has a measured value', () => {
    const projects = [
      project('unfeatured', false, [row('AUROC', '0.99')]),
      project('unmeasured', true, [row('Recall', '[TBD]')]),
      project('deepfake', true, [row('AUROC', '0.86')]),
      project('later', true, [row('Coverage', '503 tickers')]),
    ];
    expect(selectResult(projects)).toEqual({
      slug: 'deepfake',
      title: 'deepfake',
      testSet: heldOut,
      rows: [row('AUROC', '0.86')],
    });
  });

  it('leaves out placeholder values and rows measured on another test set', () => {
    const result = selectResult([
      project('deepfake', true, [
        row('Baseline AUROC', '[TBD: ViT only]'),
        row('AUROC', '0.86'),
        row('AUROC', '0.97', 'Training generators'),
        row('Recall', '0.59'),
      ]),
    ]);
    expect(result?.rows.map((r) => `${r.metric} ${r.value}`)).toEqual(['AUROC 0.86', 'Recall 0.59']);
    expect(result?.testSet).toBe(heldOut);
  });

  it('shows at most four numbers', () => {
    const values = ['0.86', '0.77', '0.93', '0.59', '0.70'];
    const result = selectResult([
      project(
        'deepfake',
        true,
        values.map((v, i) => row(`m${i}`, v)),
      ),
    ]);
    expect(result?.rows.map((r) => r.value)).toEqual(values.slice(0, 4));
  });

  it('returns nothing when no featured project has a measured value', () => {
    expect(selectResult([project('rag', true, [row('Faithfulness', '[TBD]')])])).toBeUndefined();
  });
});
