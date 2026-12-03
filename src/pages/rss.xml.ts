import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { BLOG_DESCRIPTION, TAGS } from '../lib/blog';
import { getPosts, getProfile } from '../lib/content';

export async function GET(context: APIContext) {
  if (!context.site) throw new Error('site is not set in astro.config.mjs, so feed links cannot be absolute');
  const [profile, posts] = await Promise.all([getProfile(), getPosts()]);
  return rss({
    title: `${profile.name}: blog`,
    description: BLOG_DESCRIPTION,
    site: context.site,
    items: posts.map((post) => ({
      title: post.title,
      pubDate: new Date(`${post.date}T00:00:00Z`),
      description: post.summary,
      link: `/blog/${post.slug}/`,
      categories: [TAGS[post.tag.discriminant].label],
    })),
  });
}
