import { expect, type Page, test } from '@playwright/test';
import { getProfile } from '../../src/lib/content.ts';

const profile = await getProfile();
const row = (page: Page, label: string) =>
  page.locator('dt', { hasText: new RegExp(`^${label}$`) }).locator('xpath=following-sibling::dd');
/** Content fields fold lines in YAML; the page shows them as one run of text. */
const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

test('Home shows a selected result with measured values only, linked to its project', async ({ page }) => {
  await page.goto('/');
  const result = row(page, 'Selected result');
  const values = result.locator('dl dd');
  await expect(values.first()).toBeVisible();
  await expect(values.locator('mark.tbd')).toHaveCount(0);

  const href = await result.getByRole('link').first().getAttribute('href');
  expect(href).toMatch(/^\/projects\/[^/]+\/$/);
  expect((await page.request.get(href ?? '')).status()).toBe(200);
});

test('Home shows the caveat the profile gives for its selected result', async ({ page }) => {
  test.skip(!profile.selectedResult.note, 'the profile gives no caveat');
  await page.goto('/');
  await expect(row(page, 'Selected result')).toContainText(squash(profile.selectedResult.note));
});

test('The facts under the headline include the current degree’s grades and awards', async ({ page }) => {
  await page.goto('/');
  const facts = page.locator('.intro li');
  for (const note of profile.education[0]?.notes ?? []) {
    await expect(facts.filter({ hasText: note })).toHaveCount(1);
  }
});

test('Home links the paper reading list to its GitHub repo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Papers I’m reading' })).toHaveAttribute(
    'href',
    'https://github.com/buggaticat/ML-Research-Papers-',
  );
});
