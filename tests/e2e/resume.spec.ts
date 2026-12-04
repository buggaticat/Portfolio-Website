import { expect, test } from '@playwright/test';

test('the resume page links to a PDF that is served', async ({ page, request }) => {
  await page.goto('/resume/');
  const href = await page.getByRole('link', { name: 'Download PDF' }).getAttribute('href');
  expect(href).toMatch(/^\/.+\.pdf$/);
  const response = await request.get(href ?? '');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/pdf');
});
