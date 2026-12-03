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
});
