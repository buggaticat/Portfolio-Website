import { expect, test } from '@playwright/test';
import { postSlugs } from './routes.ts';

test('/rss.xml is valid RSS with one item per published post', async ({ page, request }) => {
  const response = await request.get('/rss.xml');
  expect(response.status()).toBe(200);
  const xml = await response.text();

  // The browser's own XML parser decides validity; it reports errors as a <parsererror> element.
  const feed = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    return {
      error: doc.querySelector('parsererror')?.textContent ?? null,
      root: doc.documentElement.nodeName,
      links: [...doc.querySelectorAll('channel > item > link')].map((l) => l.textContent ?? ''),
    };
  }, xml);
  expect(feed.error).toBeNull();
  expect(feed.root).toBe('rss');

  // Compared without the trailing slash: either form reaches the post.
  const paths = feed.links.map((link) => new URL(link).pathname.replace(/\/$/, '')).sort();
  expect(paths).toEqual(postSlugs.map((slug) => `/blog/${slug}`).sort());
});
