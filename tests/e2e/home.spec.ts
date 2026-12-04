import { expect, type Page, test } from '@playwright/test';
import { getProfile, getProjects } from '../../src/lib/content.ts';
import { isMeasured, leadSentence } from '../../src/lib/placeholders.ts';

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

test('More projects gives each project a one-line summary and flags projects with no results', async ({
  page,
}) => {
  await page.goto('/');
  const items = row(page, 'More projects').locator('li');
  const shown = (await getProjects()).filter((p) => p.slug !== profile.selectedResult.project);
  await expect(items).toHaveCount(shown.length);
  for (const project of shown) {
    const item = items.filter({ has: page.locator(`a[href="/projects/${project.slug}/"]`) });
    await expect(item).toContainText(squash(leadSentence(project.summary).lead));
    const measured = project.evaluation.some((r) => isMeasured(r.value));
    await expect(item.getByText('No results yet')).toHaveCount(
      project.kind === 'project' && !measured ? 1 : 0,
    );
  }
});

test('Home links the paper reading list to its GitHub repo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Papers I’m reading' })).toHaveAttribute(
    'href',
    'https://github.com/buggaticat/ML-Research-Papers-',
  );
});
