import { configDefaults, defineConfig } from 'vitest/config';

// Unit tests only. Playwright owns tests/e2e, and agent worktrees under .claude/ or
// .worktrees/ hold whole copies of the repo whose tests would otherwise run twice.
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'tests/e2e/**', '.claude/**', '.worktrees/**'],
  },
});
