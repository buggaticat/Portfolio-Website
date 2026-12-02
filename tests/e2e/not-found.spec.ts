import { expect, test } from '@playwright/test';
import { notFoundPath } from './routes.ts';

test('an unknown URL shows the KeyError page with a way back', async ({ page }) => {
  const response = await page.goto(notFoundPath);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('KeyError: page not found');
  const main = page.getByRole('main');
  for (const [name, href] of [
    ['Home', '/'],
    ['Projects', '/projects/'],
    ['Blog', '/blog/'],
  ]) {
    await expect(main.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
  }
});
