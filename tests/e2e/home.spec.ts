import { expect, test } from '@playwright/test';

test('Home shows a selected result with measured values only, linked to its project', async ({ page }) => {
  await page.goto('/');
  const result = page.locator('dt', { hasText: /^Selected result$/ }).locator('xpath=following-sibling::dd');
  const values = result.locator('dl dd');
  await expect(values.first()).toBeVisible();
  await expect(values.locator('mark.tbd')).toHaveCount(0);

  const href = await result.getByRole('link').first().getAttribute('href');
  expect(href).toMatch(/^\/projects\/[^/]+\/$/);
  expect((await page.request.get(href ?? '')).status()).toBe(200);
});

test('Home links the paper reading list to its GitHub repo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Papers I’m reading' })).toHaveAttribute(
    'href',
    'https://github.com/buggaticat/ML-Research-Papers-',
  );
});
