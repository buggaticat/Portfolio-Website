# PLAN.md: Portfolio Website

> Status (2026-12-03): **phases 1–7 built and merged on `main`**; phase 8 partly done (404, budgets met); phase 9 (deploy) not started. Code lives at [buggaticat/Portfolio-Website](https://github.com/buggaticat/Portfolio-Website); every change lands by PR (AGENTS.md §9). Content still has `[TBD]` placeholders: run `pnpm placeholders`.

## 1. Goal

The site is for **Sean Yong**, a Maths + Statistics undergraduate at NUS (2025–2029, ASEAN Undergraduate Scholar), who wants **ML research and research-engineering** roles.

The reader is a research lead or a research-engineering recruiter. Within 30 seconds they should see three things:

1. **He evaluates honestly.** Every claim is a number with its test set, its baseline, and its limitations.
2. **He reads and understands research.** The blog explains recent papers.
3. **He has the maths.** The Maths/Stats major, the coursework, and LaTeX derivations in posts.

**Design constraint (from you):** no heavy or complicated animation. That means no WebGL/3D, no scroll-jacking, and no JS-driven motion that makes the browser lag. The site's character comes from **typography, layout, and spacing**. Motion is limited to short CSS transitions (≤200ms) on hover and focus.

## 2. Concept: **"Model Card"**

Model cards ([Mitchell et al., 2019](https://arxiv.org/abs/1810.03993)) are how ML researchers document a model: what it is for, what it was trained and tested on, how it performed, and where it fails. The site uses that format for everything. ML readers recognize it immediately, and it rewards the honesty they screen for. It is built entirely from typography and tables, so it needs no motion.

**Home: a model card for Sean Yong.**

```
Sean Yong
─────────────────────────────────────────────
Model details     Maths + Statistics, NUS (2025–2029) · ASEAN Undergraduate Scholar
Intended use      ML research / research-engineering internships
Training data     Linear Algebra, Probability, Stochastic Processes, Regression;
                  Deep Learning Specialisation; papers → /blog
Evaluation        Project                     Metric         Result   Test set
                  Deepfake Image Detector     AUROC          0.86     10k imgs, GAN+diffusion
                  RAG for Scientific PDFs     faithfulness   [TBD]    golden query set
                  …
Limitations       [your honest line, see INTAKE.md]
Contact           GitHub · LinkedIn
```

**Each project is a model card:** Summary → Intended use → Data → Method (one figure) → Evaluation (a table with the test set, the baseline, and the result) → Limitations and failure cases → What I'd try next → Links. Competition entries get a shorter version of the same card.

**Blog posts** are typeset like short papers, with KaTeX maths, highlighted code, figures, and footnotes. Each post has one tag: `paper`, `project`, or `interviews`. A `paper` post opens with a citation block (title, authors, year, arXiv link).

**Small details that fit the concept:** numbers use tabular figures (`font-variant-numeric: tabular-nums`) so they line up in columns. Every metric names its test set. The 404 page is `KeyError: page not found`. The footer shows the build date.

### Typography and layout (the main design lever)

- **One typeface: Source Serif 4** (static 400, 400 italic, 600, 700; 83 KB). It reads like a paper and sits well next to KaTeX. Tables use its tabular figures; code uses the system monospace, so nothing extra downloads. The variable optical-size font was tried first and dropped: 252 KB broke the font budget. Phase 0 prototyping was skipped at Sean's request (2026-12-02); swapping the face is a one-line token change. Per **frontend-design**, avoid the warm-cream + serif-display default.
- **Background: graph paper** (Sean picked it on 2026-12-04 from three side-by-side prototypes; the others were viridis with Galton's correlation ellipses and greige with loss-landscape contours). Content sits on a solid sheet; a faint engineering grid fills the desktop margins. CSS gradients only, no image request, screen only, and phones see just the sheet. Teal accent; dark mode is green-black.
- Body text 17–18px, line-height about 1.6, `max-width: 65ch`. Tables can break out to a wider measure.
- The type scale lives in tokens. Mostly neutral greys plus **one** accent color, with light and dark versions.
- Hierarchy comes from size, weight, whitespace, and rules (lines), not from cards or shadows.
- Fonts are self-hosted WOFF2, subset, with `font-display: swap`. KaTeX fonts load only on pages that contain maths.

## 3. Information architecture

```
/                    Home: the "Sean Yong" model card
/projects            list: Deepfake, RAG, ETL; competitions below
/projects/[slug]     project model card
/blog                all posts, newest first; tag filter links
/blog/tag/[tag]      paper | project | interviews  (static pages, no JS)
/blog/[slug]         post (MDX: KaTeX, code, images)
/about               bio, education, coursework, skills, languages
/resume              print-ready resume (no phone/email) + PDF download (public/sean-yong-resume.pdf)
/rss.xml             blog feed
/keystatic           editor (login required; GitHub accounts with repo access only)
404                  KeyError: page not found
```

**Cut list (Subtract Before You Add):** from-scratch implementations section (your call), separate reading-log tab (folded into blog `paper` posts), contact form, comments, analytics dashboards, photo, i18n.

## 4. Blog editing: **Keystatic**

Requirement: Sean writes and publishes posts from the website itself, with no code editor and no git commands.

- **Writing:** go to `/keystatic` and log in with GitHub. Write in a rich-text editor (headings, maths, code blocks, image upload, footnotes). Save as draft or publish.
- **Publishing:** clicking Publish commits the post to the GitHub repo, and Vercel rebuilds the site in about a minute.
- **Storage:** posts are MDX files in the repo, so Sean owns them, they are versioned, and they move with the site if hosting changes. There is no database and no monthly cost.
- **Security:** only GitHub accounts with write access to the repo can save. Every other page stays static.
- **Also editable in Keystatic:** projects and the profile (the home-page model card), so updating a metric doesn't need code either.

**Maths: verified 2026-12-02.** Keystatic's serializer escapes `_` and `` in plain text, so `$…$` LaTeX would break. Maths therefore uses two editor components, **Math** (inline) and **Equation** (display), whose LaTeX lives in a `tex` prop. KaTeX renders it at build time, with its CSS only on posts that contain maths. `scripts/keystatic-roundtrip.mjs` drives the editor, saves, and checks that every `tex` prop is byte-identical. It passed, including inserting new maths through the editor. Details: [notes/keystatic-mdx-roundtrip.md](notes/keystatic-mdx-roundtrip.md).

## 5. Data model (Foundational Thinking, Model the Domain)

The Keystatic config is the **single source of truth** for content shapes. Astro reads content through Keystatic's reader, with types derived from the config, so no zod schemas are written by hand in parallel (Type System Discipline). Phase 1 confirms this wiring with **docs-lookup** before any code is written.

```ts
Profile (singleton) { name; headline; location; graduation; availability; lookingFor;
                      selectedResult: {project: Project['slug']; metrics: string[]}; education: {school; degree; years; gpa?}[];
                      coursework: string[]; certifications: string[]; languages: string[];
                      limitations: string; links: {github; linkedin; readingList} }

Project { slug; title; kind: 'project' | 'competition'; date; order; featured: boolean;
          stack: string[]; summary; intendedUse; data; method; figure?: Image;
          eval: { metric; value; testSet; baseline?: string }[];
          limitations: string[]; next: string[];
          links: { kind: 'repo' | 'demo' | 'writeup'; href: URL }[] }

Post = { slug; title; date; summary; draft: boolean; body: MDX; project?: Project['slug'] } &
       ( { tag: 'paper'; paper: { title; authors; year; url } }
       | { tag: 'project' | 'interviews' } )
```

Build-time invariants (the build fails, with a test proving each one):

- A `paper` post must have a citation block. Other tags must not have one.
- `post.project` must name an existing project.
- A featured project must have at least one `eval` row, because a model card without an evaluation contradicts the concept.
- Draft posts are never built.

## 6. Tech stack

| Choice                                                  | Why                                                                                                                               |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Astro** + TypeScript strict                           | Content-first and ships zero JS by default. Every page except the editor is prerendered.                                          |
| **Keystatic** (`@keystatic/astro`), GitHub storage mode | Editor inside the site, with posts stored in the repo (§4).                                                                       |
| `@astrojs/vercel` adapter                               | Server routes only for `/keystatic` and its API. Everything else is static.                                                       |
| MDX + `remark-math` + `rehype-katex`                    | Maths rendered to HTML **at build time**, so it costs no client JS. KaTeX CSS loads only on posts that contain maths.             |
| Shiki (built into Astro)                                | Code highlighting at build time.                                                                                                  |
| Vanilla CSS with custom properties                      | One tokens file, with light and dark themes.                                                                                      |
| Vitest + Playwright                                     | Invariant tests, page checks with screenshots, and axe accessibility checks.                                                      |
| pnpm, Biome                                             | Package manager, plus lint and format.                                                                                            |
| **Vercel**, free `*.vercel.app` subdomain               | Free tier, a preview URL for each PR, and it rebuilds when Keystatic commits. A custom domain can be added later with no rebuild. |

## 7. Quality budgets (enforced by script, Build the Lever)

- Lighthouse ≥ 95 on all four categories, mobile profile, median of 5 runs.
- Home page: under 15 KB of JS, under 150 KB total transfer (excluding images), LCP under 1.5s on throttled 4G.
- Fonts: at most 2 families and 4 files, under 100 KB combined. KaTeX fonts are excluded but load only on maths pages. CLS under 0.05.
- Motion: CSS only, ≤200ms, animating only `opacity`, `color`, `background-color`, and `transform`. `prefers-reduced-motion` turns off all transitions.
- 0 axe violations. Fully keyboard-navigable.
- `scripts/budget.ts` checks the built site, and CI fails if a budget is exceeded.

## 8. Phases (Sequence Verifiable Units)

| #   | Phase                                                                                                                        | Done when                                                                                                                                                | Status |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| 0   | **Prototype**: home card, one project card, and one maths blog post as throwaway HTML, in 2 font pairings, with real content | Screenshots side by side, and a font pairing chosen                                                                                                      | Skipped (Sean: build directly) |
| 1   | **Scaffold**: Astro, TS strict, Biome, Vitest, Playwright, CI                                                                | `pnpm check` green and an empty page served locally                                                                                                      | Done |
| 2   | **Keystatic + maths spike** (riskiest part first)                                                                            | A post written **in the Keystatic editor** with inline and display maths, code, and an image renders correctly in the built page (Playwright screenshot) | Done |
| 3   | **Content model + seed content** from INTAKE.md                                                                              | Invariant tests pass, and a `paper` post missing its citation fails the build                                                                            | Done; [TBD]s remain |
| 4   | **Home model card**                                                                                                          | Correct at 375px and 1440px, light and dark. axe clean. No JS.                                                                                           | Done |
| 5   | **Project list + project cards**                                                                                             | All 3 projects + 2 competitions render. Eval tables align.                                                                                               | Done |
| 6   | **Blog**: index, tag pages, post page, RSS                                                                                   | Tag pages need no JS. The feed validates.                                                                                                                | Done |
| 7   | **About + /resume** print view                                                                                               | Print preview fits on 1 page                                                                                                                             | Done |
| 8   | **Polish**: SEO (`Person` structured data, OG image per page), 404, focus states                                             | Budgets in §7 met, with numbers recorded                                                                                                                 | Partly: 404, focus, budgets done; SEO/OG not yet |
| 9   | **Deploy to Vercel**, production GitHub login for Keystatic, a 1-page "how to post" guide for Sean                           | **Pause for Sean's go-ahead before the first deploy.** Live URL checked on a real phone, and a test post published from the live editor                  | Not started |

## 9. Decisions (made 2026-12-02)

| Topic                        | Decision                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| Target                       | ML research / research engineering                                                         |
| Concept                      | Model Card                                                                                 |
| Pages                        | Home, Projects, Blog, About, Resume                                                        |
| Blog editing                 | Keystatic in the site, GitHub login                                                        |
| Blog content                 | Paper explainers, project write-ups, interview experiences. Needs LaTeX, code, and images. |
| Paper notes                  | Blog posts tagged `paper`, with no separate tab                                            |
| From-scratch implementations | Left out                                                                                   |
| Contact                      | GitHub + LinkedIn only (no email, no phone)                                                |
| Name                         | Sean Yong                                                                                  |
| Domain                       | Free Vercel subdomain for now                                                              |
| Photo                        | None                                                                                       |

## 10. Risks

- **Empty blog at launch.** A Blog tab with nothing in it hurts. Mitigation: launch with at least 2 posts (see INTAKE.md §G), and hide tag filters until a tag has 3 or more posts.
- **Missing numbers.** The RAG project has eval metrics on the resume but no values. A model card with "[TBD]" contradicts the concept, so every featured project needs real numbers before launch.
- **Repos linked from the site.** Four repos have no README, and the GitHub bio reads "idk how to code pls help me :(". Visitors will click through, so fix these before launch (INTAKE.md §H).
- **Keystatic maths** is unverified (§4). Phase 2 tests it before anything depends on it.
- **The resume PDF.** Sean's own PDF has his phone number and email, which conflicts with the contact decision. The site's PDF is printed from `/resume` instead (`pnpm resume:pdf`, committed; CI fails if it is stale or shows contact details). See [notes/resume-pdf.md](notes/resume-pdf.md).
