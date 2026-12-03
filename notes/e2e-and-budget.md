# E2E tests and the page-weight budget

- **E2E runs against `astro dev`, not `astro preview`.** Astro 7 refuses preview with the Vercel adapter: "The @astrojs/vercel adapter does not support the preview command."
- **Use `127.0.0.1`, not `localhost`, for the test server.** With several worktrees running dev servers, `localhost:4334` once reached another worktree's server on `[::1]` while ours listened on `127.0.0.1`, and half the suite tested the wrong branch. `playwright.config.ts` passes `--host 127.0.0.1` and uses that origin.
- **A missing route renders the 404 page**, which passes layout and axe checks by itself. Every page check asserts the status code first so a missing page can't pass.
- **In dev, unknown URLs return 404** with `src/pages/404.astro` rendered at the requested path, so a URL under `/projects/` marks Projects as current. The test uses `/definitely-not-a-page/`.
- **Built static files land in `.vercel/output/static/`** (not `dist/`). `pnpm budget` reads from there.
- **Font budget vs reality:** the budget counts every style of every unicode-range subset the page's characters touch (an upper bound). On the stub home page Chromium actually downloaded 1 file (latin normal, 122 kB); the budget counts 2 (normal + italic, 252.5 kB). Pages with italic text (model-card labels) really download both.
