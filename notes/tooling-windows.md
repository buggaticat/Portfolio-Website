# Tooling on Windows

- **Run pnpm with `CI=true`** (e.g. `CI=true pnpm install`). Without it, pnpm 11 can wait on an interactive prompt in a non-TTY shell and never exit.
- **pnpm settings go in `pnpm-workspace.yaml`**, not `.npmrc` (pnpm 11 ignores `node-linker` in `.npmrc`).
- **`nodeLinker: hoisted` is required for `astro build`.** The Vercel adapter copies the server function's `node_modules` and recreates pnpm's symlinks, which fails with `EPERM` on Windows without Developer Mode. The hoisted layout has no symlinks to recreate.
- **TypeScript is pinned to 6.** `astro check` does not support TypeScript 7 yet.
- **Biome only checks code** (`src/**/*.{ts,astro,css}`, scripts, tests, root configs). Markdown docs are human-owned and YAML/MDX content is written by Keystatic, so Biome must not reformat them. Biome's Astro support misreads template usage as unused variables, so those two rules are off for `.astro` files.
- **YAML placeholders must be quoted.** `[TBD: x]` contains `: `, which breaks unquoted one-line YAML values.
