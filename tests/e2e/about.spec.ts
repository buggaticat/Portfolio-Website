import { expect, test } from '@playwright/test';

test('About links the projects it mentions to their cards', async ({ page }) => {
  await page.goto('/about/');
  const bio = page.locator('main');
  for (const [name, href] of [
    ['deepfake detector', '/projects/deepfake-image-detector/'],
    ['retrieval-augmented QA system', '/projects/rag-scientific-pdf-qa/'],
  ] as const) {
    const link = bio.getByRole('link', { name });
    await expect(link).toHaveAttribute('href', href);
    expect((await page.request.get(href)).status()).toBe(200);
  }
});
