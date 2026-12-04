import { describe, expect, it } from 'vitest';
import { selectResult } from './selected-result';

const heldOut = '10,000 images from 20 generators unseen in training';
const row = (metric: string, value: string, testSet = heldOut) => ({ metric, value, testSet, baseline: '' });
const deepfake = {
  slug: 'deepfake',
  title: 'Deepfake Image Detector',
  evaluation: [
    row('AUROC', '0.8624'),
    row('Accuracy', '0.772', 'Same test split, threshold 0.5'),
    row('Recall@5', '0.31'),
    row('Recall (fake)', '0.5852', 'Same test split, threshold 0.5'),
    row('Baseline AUROC', '[TBD: ViT only]'),
  ],
};

describe('selectResult', () => {
  it('shows the named metrics in the profile’s order, with the first one’s test set', () => {
    const result = selectResult({ project: 'deepfake', metrics: ['Recall', 'AUROC'] }, [deepfake]);
    expect(result?.rows.map((r) => `${r.metric} ${r.value}`)).toEqual([
      'Recall (fake) 0.5852',
      'AUROC 0.8624',
    ]);
    expect(result?.testSet).toBe('Same test split, threshold 0.5');
    expect(result?.slug).toBe('deepfake');
  });

  it('leaves out metrics that are missing or not measured yet', () => {
    const result = selectResult({ project: 'deepfake', metrics: ['AUROC', 'Baseline AUROC', 'F1'] }, [
      deepfake,
    ]);
    expect(result?.rows.map((r) => r.metric)).toEqual(['AUROC']);
  });

  it('returns nothing when no named metric is measured', () => {
    expect(selectResult({ project: 'deepfake', metrics: ['Baseline AUROC'] }, [deepfake])).toBeUndefined();
  });

  it('fails when the project does not exist', () => {
    expect(() => selectResult({ project: 'rag', metrics: ['AUROC'] }, [deepfake])).toThrow(
      'selected result names project "rag", which does not exist',
    );
  });
});
