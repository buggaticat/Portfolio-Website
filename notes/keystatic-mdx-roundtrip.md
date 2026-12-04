# Keystatic MDX round-trip (Keystatic 0.6.10, Astro 7.4, checked 2026-12-02)

Re-check after any Keystatic or Astro upgrade: start `astro dev`, then `node scripts/keystatic-roundtrip.mjs http://127.0.0.1:<port>`. Last passed 2026-12-04 after the editor label changes. It edits a post in the editor, saves, prints the diff, checks every `tex` prop and restores the file.

- **Math/Equation `tex` props survive byte-identical.** Backslashes, `_`, `^`, `{}`, `&`, `<` and `\\` are written raw.
- **`"` inside tex is saved as `&#x22;`.** MDX decodes it back, so KaTeX still gets `"`.
- **Tex containing a newline is saved as a multi-line tag** (`<Equation\n  tex="…"\n/>`). MDX strips leading whitespace on the continuation line, which makes no difference to TeX.
- **Body reformatting on every save:** the blank line after the frontmatter `---` is removed and `_em_` becomes `*em*`. Folded YAML (`>-`) summaries are re-wrapped at about 80 columns. These diffs are expected noise.
- **A newly inserted inline Math is empty until edited.** If the author never fills it in, `<Math />` is saved anyway: the required-length validation is not enforced on component props. `renderTex` renders "empty formula" highlighted and warns at build.
- **The editor shows LaTeX source, not a typeset preview.** `ContentView` on each component renders `value.tex` as text, so chips have no `data-component` attribute; scripts find them by text ("empty formula" for a new one).
- **`src/lib/content.ts` memoizes posts per process**, so in `astro dev` titles and summaries stay stale after a Keystatic save until the server restarts. Post bodies, which come from Astro's collection, do update.
  Still seen on 2026-12-04 despite the `import.meta.env?.DEV` reset in `loadChecked`: hand edits to `src/content/projects/*.yaml` kept rendering the old text until a `.astro` or `.ts` file changed or the server restarted. Restart `astro dev` before screenshotting a content-only edit.
