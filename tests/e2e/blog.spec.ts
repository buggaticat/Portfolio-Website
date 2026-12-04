import { expect, test } from '@playwright/test';
import { postSlugs } from './routes.ts';

test('/blog/ links every published post and no draft, or says posts are coming', async ({ page }) => {
  const response = await page.goto('/blog/');
  expect(response?.status()).toBe(200);
  const main = page.getByRole('main');

  const postLinks = main.locator('a[href^="/blog/"]:not([href^="/blog/tag/"])');
  const hrefs = await postLinks.evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(hrefs.sort()).toEqual(postSlugs.map((slug) => `/blog/${slug}/`).sort());

  if (postSlugs.length === 0) await expect(main).toContainText('First posts are on the way');
});
