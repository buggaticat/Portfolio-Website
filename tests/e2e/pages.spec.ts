// Checks every HTML route must pass, whatever its content (AGENTS.md §3, PLAN.md §7).
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { type HtmlRoute, htmlRoutes } from './routes.ts';

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const colorSchemes: Array<'light' | 'dark'> = ['light', 'dark'];

// Every check asserts the status first. A missing route renders the 404 page, which passes
// the layout and axe checks on its own, so without this a missing page would look healthy.
async function visit(page: Page, route: HtmlRoute) {
  const response = await page.goto(route.path);
  expect(response?.status(), `status of ${route.path}`).toBe(route.status);
}

for (const route of htmlRoutes) {
  test.describe(route.path, () => {
    test(`responds ${route.status} with exactly one h1`, async ({ page }) => {
      await visit(page, route);
      // querySelectorAll stays out of shadow roots, so the dev toolbar's markup is not counted.
      expect(await page.evaluate(() => document.querySelectorAll('h1').length)).toBe(1);
    });

    test(`marks ${route.current ?? 'no link'} as the current page`, async ({ page }) => {
      await visit(page, route);
      const current = page.locator('.site-header a[aria-current="page"]');
      await expect(current).toHaveCount(route.current ? 1 : 0);
      if (route.current) await expect(current).toHaveAttribute('href', route.current);
    });

    test('has no horizontal scroll at 375px', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 800 });
      await visit(page, route);
      await page.evaluate(() => document.fonts.ready);
      const { scrollWidth, clientWidth } = await page.evaluate(() => {
        const root = document.documentElement;
        return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth };
      });
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });

    for (const colorScheme of colorSchemes) {
      test(`has no axe violations in ${colorScheme} mode`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await visit(page, route);
        const { violations } = await new AxeBuilder({ page })
          .withTags(wcagTags)
          .exclude('astro-dev-toolbar') // injected by `astro dev`, not part of the site
          .analyze();
        const summary = violations.map((v) => ({
          id: v.id,
          help: v.help,
          targets: v.nodes.map((n) => n.target),
        }));
        expect(summary).toEqual([]);
      });
    }
  });
}
