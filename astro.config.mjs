import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';
import { defineConfig } from 'astro/config';

// Every page is prerendered; only Keystatic's /keystatic and /api/keystatic routes
// run on demand, which is why an adapter is needed at all.
export default defineConfig({
  site: 'https://seanyong.vercel.app',
  integrations: [react(), mdx(), keystatic()],
  adapter: vercel(),
  markdown: {
    shikiConfig: {
      // Lowest token contrast on --color-surface: 4.62:1 light, 5.97:1 dark. On the navy
      // surface github-dark-default's comments drop to 4.12:1 (fails WCAG AA); the plain
      // github-light / github-dark pair is worse still.
      themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
      // No inline colors: post CSS picks --shiki-light or --shiki-dark per color scheme.
      defaultColor: false,
    },
  },
});
