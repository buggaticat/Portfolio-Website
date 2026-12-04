// Every route PLAN.md §3 promises, discovered from content so a new project or post is
// tested without editing this file. Content is read through src/lib/content.ts, the same
// reader the pages use, so drafts are skipped exactly as the build skips them.
import { TAGS } from '../../src/lib/blog.ts';
import { getPosts, getProjects } from '../../src/lib/content.ts';

/** The header link that should carry aria-current="page"; `null` when none should. */
export type NavHref = '/' | '/projects/' | '/blog/' | '/about/' | '/resume/';

export type HtmlRoute = { path: string; status: 200 | 404; current: NavHref | null };

export const projectSlugs = (await getProjects()).map((p) => p.slug);
export const postSlugs = (await getPosts()).map((p) => p.slug);

export const notFoundPath = '/definitely-not-a-page/';

export const htmlRoutes: HtmlRoute[] = [
  { path: '/', status: 200, current: '/' },
  { path: '/projects/', status: 200, current: '/projects/' },
  ...projectSlugs.map(
    (slug): HtmlRoute => ({ path: `/projects/${slug}/`, status: 200, current: '/projects/' }),
  ),
  { path: '/blog/', status: 200, current: '/blog/' },
  ...postSlugs.map((slug): HtmlRoute => ({ path: `/blog/${slug}/`, status: 200, current: '/blog/' })),
  // Every tag page is built, even with no posts, so each must render and pass axe.
  ...Object.keys(TAGS).map(
    (tag): HtmlRoute => ({ path: `/blog/tag/${tag}/`, status: 200, current: '/blog/' }),
  ),
  { path: '/about/', status: 200, current: '/about/' },
  { path: '/resume/', status: 200, current: '/resume/' },
  { path: notFoundPath, status: 404, current: null },
];
