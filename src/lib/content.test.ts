import { describe, expect, it } from 'vitest';
import { findContentErrors } from './content';

const evalRow = { metric: 'AUROC', value: '0.86', testSet: 'test', baseline: '' };

describe('findContentErrors', () => {
  it('accepts consistent content', () => {
    const projects = [{ slug: 'a', featured: true, evaluation: [evalRow] }];
    expect(findContentErrors(projects, [{ slug: 'p', project: 'a' }])).toEqual([]);
  });

  it('rejects a featured project with no evaluation', () => {
    const errors = findContentErrors([{ slug: 'a', featured: true, evaluation: [] }], []);
    expect(errors).toEqual(['project "a" is featured but has no evaluation rows']);
  });

  it('allows an unfeatured project with no evaluation', () => {
    expect(findContentErrors([{ slug: 'a', featured: false, evaluation: [] }], [])).toEqual([]);
  });

  it('rejects a post linking to a missing project', () => {
    const errors = findContentErrors([], [{ slug: 'p', project: 'ghost' }]);
    expect(errors).toEqual(['post "p" links to project "ghost", which does not exist']);
  });
});
