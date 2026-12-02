// Pure blog rules: tag naming, which tag filters to show, date formatting, maths detection.
import type { Post, PostTag } from './content';

export const TAGS = {
  paper: { label: 'Paper notes', heading: 'Paper notes' },
  project: { label: 'Project write-up', heading: 'Project write-ups' },
  interviews: { label: 'Interviews', heading: 'Interviews' },
} satisfies Record<PostTag, { label: string; heading: string }>;

export const BLOG_DESCRIPTION = 'Notes on papers, write-ups of my projects, and interview experiences.';

// A tag filter with one or two posts behind it makes the blog look empty (PLAN.md §10).
export const MIN_POSTS_PER_FILTER = 3;

export type TagCount = { tag: PostTag; count: number };

/** Tags that have at least one post, in TAGS order. */
export function tagCounts(posts: Pick<Post, 'tag'>[]): TagCount[] {
  // Sound: TAGS is a literal checked against Record<PostTag, …>, so its keys are exactly PostTag.
  const order = Object.keys(TAGS) as PostTag[];
  return order
    .map((tag) => ({ tag, count: posts.filter((p) => p.tag.discriminant === tag).length }))
    .filter((t) => t.count > 0);
}

/** Tags with enough posts to earn a filter link on /blog. */
export function filterTags(posts: Pick<Post, 'tag'>[]): TagCount[] {
  return tagCounts(posts).filter((t) => t.count >= MIN_POSTS_PER_FILTER);
}

const longDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-12-02" → "2 December 2026". Keystatic stores dates as ISO calendar dates. */
export function formatDate(isoDate: string): string {
  return longDate.format(new Date(`${isoDate}T00:00:00Z`));
}

/** Whether an MDX body uses the Math or Equation component, so the page needs KaTeX CSS. */
export function hasMath(mdxBody: string): boolean {
  return /<(?:Math|Equation)\b/.test(mdxBody);
}
