// Astro only compiles post bodies (MDX). Typed metadata comes from src/lib/content.ts,
// so no schema is declared here: keystatic.config.ts is the source of truth.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

export const collections = {
  posts: defineCollection({
    loader: glob({ pattern: '*.mdx', base: './src/content/posts' }),
  }),
};
