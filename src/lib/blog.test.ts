import { describe, expect, it } from 'vitest';
import { filterTags, formatDate, hasMath, tagCounts } from './blog';

const post = (tag: 'paper' | 'project' | 'interviews') =>
  tag === 'paper'
    ? {
        tag: {
          discriminant: tag,
          value: { paperTitle: 't', authors: 'a', year: 2021, url: 'https://arxiv.org/abs/1' },
        },
      }
    : { tag: { discriminant: tag, value: null } };

describe('tag filters', () => {
  it('shows no filter while every tag has fewer than 3 posts', () => {
    expect(filterTags([post('paper'), post('project'), post('project')])).toEqual([]);
  });

  it('shows a filter once a tag reaches 3 posts', () => {
    const posts = [post('project'), post('paper'), post('project'), post('project'), post('interviews')];
    expect(filterTags(posts)).toEqual([{ tag: 'project', count: 3 }]);
  });

  it('counts only tags that have posts, in a fixed order', () => {
    expect(tagCounts([post('interviews'), post('paper'), post('interviews')])).toEqual([
      { tag: 'paper', count: 1 },
      { tag: 'interviews', count: 2 },
    ]);
  });
});

describe('formatDate', () => {
  it('writes the day, full month and year', () => {
    expect(formatDate('2026-12-02')).toBe('2 December 2026');
  });

  it('does not shift the day across time zones', () => {
    expect(formatDate('2026-01-01')).toBe('1 January 2026');
  });
});

describe('hasMath', () => {
  it('detects inline and display maths components', () => {
    expect(hasMath('where <Math tex="x" /> is')).toBe(true);
    expect(hasMath('<Equation\n  tex="a"\n/>')).toBe(true);
  });

  it('ignores prose that only mentions maths', () => {
    expect(hasMath('Mathematics and <MathJax> are not components we render')).toBe(false);
  });
});
