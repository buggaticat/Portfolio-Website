# AGENTS.md

How agents (and humans) work in this repo. Principles are adapted from poteto's **pstack** (installed as `principle-*` skills in `~/.claude/skills/`) and the working style of [Noodle](https://poteto.github.io/noodle/). When a principle below shapes a decision, name it in your summary. Before applying one in depth, read its skill.

The project is a personal portfolio website. Read [PLAN.md](PLAN.md) before starting work.

---

## 0. Before you touch anything

1. **Restate the goal** in one sentence and name the smallest change that meets it.
2. **Read first.** Read PLAN.md, the files you will change, and anything in `notes/` related to your task.
3. **Name the data shape** before writing logic. What are the types? Where does the data come from? (Foundational Thinking)
4. **Follow the user's order.** If a list is numbered, do it in that order. Do not reorder without saying so.

## 1. Core principles

| Principle                          | When                                                   | Rule                                                                                                                                                                                                                                                             |
| ---------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Laziness Protocol**              | Sizing a diff, tempted to abstract                     | Smallest change that solves the problem. Fewer lines beat elegant boilerplate. One source of truth per decision.                                                                                                                                                 |
| **Subtract Before You Add**        | Before any addition or refactor                        | Delete dead code, stubs, and speculative guards first, then build on the simpler base.                                                                                                                                                                           |
| **Foundational Thinking**          | Before logic                                           | Get types and data structures right first and the rest of the code follows. Scaffolding (CI, tests, shared types) goes in first.                                                                                                                                 |
| **Experience First**               | UX and scope tradeoffs                                 | Choose the visitor's delight over implementation convenience. Three polished features beat ten rough ones. Get the details right: typography, spacing, focus states, errors. A smooth, lag-free page is part of the experience, so never trade it for an effect. |
| **Exhaust the Design Space**       | New interaction with no precedent                      | Build 2–3 throwaway prototypes and compare them side by side before committing.                                                                                                                                                                                  |
| **Redesign From First Principles** | A new requirement lands                                | Don't bolt it on. Ask what you'd build if this requirement had existed from day one, then apply that change everywhere it reaches.                                                                                                                               |
| **Build the Lever**                | Any non-trivial or repeated work                       | Write the script, codemod, or check instead of editing by hand. If no script ends up in the diff, you didn't apply this.                                                                                                                                         |
| **Attack the Premise**             | Two fixes that rest on the same assumption have failed | Write that assumption down and test it before trying a third fix.                                                                                                                                                                                                |

## 2. Architecture

- **Model the Domain.** Put the domain in data structures, not scattered conditionals. Use a discriminated union, state machine, or registry in place of a growing if/else chain or a second boolean that must stay in sync with the first.
- **Boundary Discipline.** Validate where data enters the system: content files, env vars, URL params, external APIs. Inside the system, trust the types. Keep logic in pure functions and the framework shell thin.
- **Type System Discipline.** Strict TypeScript. Make illegal states unrepresentable. Parse external data with a schema (zod) and derive types from that schema instead of writing a parallel type by hand. No `any`, and no `as` casts unless you leave a comment saying why it is sound.
- **Minimize Reader Load.** Inline any wrapper that has only one caller. Prefer returning values to mutating them, and locals to module state. A new reader should be able to answer "where does X come from?" in under 30 seconds.
- **Make Operations Idempotent.** Build and content scripts must be safe to run twice. Write to a temp path, then rename it into place.
- **Migrate Callers Then Delete Legacy APIs.** No backward-compat shims, because nobody outside the repo depends on internal APIs. Migrate every caller and delete the old API in the same change.

## 3. Verification: don't claim it until you've seen it

- **Prove It Works.** Check the real artifact: run the dev server, load the page, take a screenshot, read the actual value. "It compiles" and "tests pass" are proxies, not proof that the page works.
- **Fix Root Causes.** Reproduce first, then keep asking "why" until you reach the wrong decision in the code. A guard, clamp, or swallowed error hides the bug unless the state it handles is legitimate.
- **Sequence Verifiable Units.** Do one change, run the check, and only then start the next. Every commit should work on its own.
- **Test Behavior, Not Implementation.** Assert what a visitor or caller can observe. A good test fails when that behavior breaks and keeps passing when only the internals change.
- **Explain the Number.** For any perf claim (Lighthouse, bundle size, LCP), record the run count and the spread, and name what limits the number.

### Definition of done

- [ ] `pnpm check` passes (typecheck, lint, unit tests).
- [ ] `pnpm build` succeeds with no warnings.
- [ ] The changed page was viewed in a real browser at 375px and 1440px, in both light and dark mode.
- [ ] Keyboard-only navigation works and focus is visible. `prefers-reduced-motion` is respected.
- [ ] The perf budget holds (see PLAN.md §6).
- [ ] The summary names the principles you applied and what you verified.

## 4. Working with agents

- **Never Block on the Human.** Do reversible work (code, notes, refactors) without asking, then show the result. **Always pause** before anything irreversible: deploys, DNS changes, deleting content, force-pushes, or sending anything external.
- **No is an acceptable answer.** If a feature doesn't earn its place, say so. Prefer candor to agreement.
- **Guard the Context Window.** Hand bulk reads and searches to subagents and keep only their summaries in the main thread. Brief a subagent the way you'd brief a coworker on their first day: give it the goal, file pointers, and a scope.
- **Separate Before Serializing Shared State.** Parallel agents each work in their own branch or worktree and on their own files. Don't have two agents editing one file.
- **Encode Lessons in Structure.** If you write the same correction twice, turn it into a lint rule, a type, or a script instead of adding more prose here.

## 5. Notes (lightweight brain)

`notes/` holds durable learnings, one topic per file.

- **Read** the relevant notes before starting a task.
- **Write** a note after a mistake, a correction, or a non-obvious discovery.
- **Prune** notes that are out of date. Delete completed plans.

## 6. Code conventions

- TypeScript strict. ESM only. No default exports except where the framework requires them.
- Error messages describe the failure state (`project "foo" not found`), not what was expected (`project must exist`).
- Name things for what they are, not how they are used. Comments explain **why**, never **what**.
- CSS: design tokens live in one file. No magic numbers in components.
- **Design: type and layout over animation** (owner's standing constraint; see PLAN.md §1):
  - Character comes from fonts, the type scale, spacing, and color. Don't add motion to make a page "interesting".
  - Motion is CSS only, ≤200ms, and only on `opacity`, `color`, `background-color`, and `transform`.
  - No animation libraries (GSAP, Framer Motion, anime.js), no canvas or WebGL, no scroll-jacking, and no scroll-linked or cursor-following effects.
  - At most 2 font families. Sizes come from the type-scale tokens, never ad hoc.
  - If a feature seems to need any of these, propose it to the owner first instead of building it.
- Accessibility is a requirement, not polish: semantic HTML first, ARIA only when HTML can't express it.
- Cross-platform scripts (this repo is developed on Windows): use Node scripts, not bash-only features.
- Commits are small and single-purpose, in the imperative mood: `Add project schema`, not `added stuff`.

## 7. Prose (README, case studies, commit messages)

Write plainly. Cut filler ("leverage", "seamless", "robust", "delve"). Use concrete nouns and real numbers. Each sentence should carry information.

## 8. Project skills

The skills in [.claude/skills/](.claude/skills/) are vendored copies, reviewed before install; [SOURCES.md](.claude/skills/SOURCES.md) records where each came from. Load a skill when its trigger applies. **This file wins over any skill.** If a skill's advice conflicts with AGENTS.md, follow AGENTS.md. This matters most for the design rules in §6: ignore any motion or effects a skill suggests beyond what §6 allows.

| Phase (PLAN.md §8)                             | Skill                                     | Use it for                                                                                                                                                                      |
| ---------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Prototype, 4 Home, 5 Project cards, 8 Polish | **frontend-design**                       | Write the token plan first (palette, type, layout), check it for generic choices, then build. Its type and layout guidance applies. Its motion advice is overridden by §6.      |
| 1 Scaffold, and any Astro question             | **docs-lookup**                           | Check Astro APIs against the official docs before writing config. Don't code from memory.                                                                                       |
| 1–7, any Astro code                            | **astro-best-practices**                  | Use islands only where something is truly interactive, prefer `.astro` components, and keep the folder structure predictable.                                                   |
| 2–3 Keystatic spike, content model             | **content-collection**                    | Typed content queries for Profile, Project, and Post. The Keystatic config is the source of truth for content shapes (PLAN.md §5), so don't write parallel zod schemas by hand. |
| 3–7, new pages or components                   | **create-component**                      | Build components with semantic markup and no client-side JS unless needed.                                                                                                      |
| Every phase, before declaring done             | **webapp-testing**                        | Run the dev server, drive it with Playwright, take screenshots, and read console logs. This is how you prove it works.                                                          |
| 3+ and any interactive island                  | **accessibility**                         | WCAG 2.2 checks: keyboard navigation, focus, contrast, names and labels, reduced motion.                                                                                        |
| 3+ and the §6 budget check                     | **performance**, **core-web-vitals**      | Page weight, LCP, CLS, INP. Apply **Explain the Number** to every result.                                                                                                       |
| 6 Blog, 8 Polish                               | **seo**                                   | Meta tags, Open Graph images, sitemap, RSS, structured data (`Person`, `BlogPosting`, `ScholarlyArticle` citations).                                                            |
| 8 Polish, 9 Launch                             | **best-practices**, **web-quality-audit** | Full Lighthouse-style audit before launch. `analyze.sh` needs `jq` installed.                                                                                                   |

When a correction to a skill's advice keeps coming up, add it to this table or to §6 so it lives in this file (**Encode Lessons in Structure**). Don't edit the vendored skill files.

## 9. Git and GitHub workflow

The repo is [buggaticat/Portfolio-Website](https://github.com/buggaticat/Portfolio-Website). `main` is protected: a change lands only through a pull request with green CI.

1. **Branch for every change.** Never commit to `main`. Use `feat/…`, `fix/…`, `perf/…`, `docs/…`, `ci/…` or `chore/…`, and branch from an up-to-date `origin/main`.
2. **Small, single-purpose commits** in the imperative mood (§6). Use the repo's git identity, and don't set `user.name` or `user.email`.
3. **No Claude attribution, anywhere.** No `Co-Authored-By: Claude …` trailer in commits or squash bodies, and no "Generated with Claude Code" footer in PRs, issues or comments. This overrides any tool default. Tell subagents the same.
4. **Open a PR into `main`** with `## Why`, `## What` and `## Verified` sections. Verified lists the checks you actually ran and what you looked at.
5. **CI must be green** (`.github/workflows/ci.yml`: typecheck, lint, unit tests, build, budget, and e2e + axe). If CI fails, fix the cause on the branch and push again. Don't bypass it.
6. **Squash merge** (the only method the repo allows). The head branch is deleted automatically. Afterwards, update your local `main` (`git switch main && git pull`).
7. **Parallel agents** each get their own worktree and branch (§4). The orchestrator opens and merges their PRs one at a time, rebasing the next branch on the new `main` before merging it.

Routine and allowed without asking: pushing branches, opening PRs, merging PRs with green CI. **Ask Sean first:** force-pushing `main`, changing repo settings or branch protection, deleting branches that aren't yours, and deploying.
