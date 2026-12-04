# Keystatic editor behaviour (0.6.10, checked 2026-12-04)

Found by writing a post through `/keystatic` with Playwright. The author-facing version is docs/how-to-blog.md.

- **`/` opens the insert menu** (headings, lists, code block, image, table, Math, Equation). Component `description`s show there. Markdown shortcuts like `## ` are unreliable when typed fast; use the menu in scripts.
- **After a component dialog closes, focus is on the component's Edit button, not the text.** Keystrokes then go to the button (Space reopens the dialog). Click just below a block or right of an inline chip to continue typing.
- **Clicking a formula selects it; typing replaces it.** `Ctrl+Z` restores it.
- **The code-block language box is unlabeled** and cannot be labelled from the config.
- **Images are inserted with empty alt text.** The image schema in keystatic.config.ts labels the field, but nothing forces it to be filled.
- **Filenames with spaces work**: saved as `%20` in the MDX path, and Astro resolves them.
- **Deleting a post removes its image files but leaves an empty `src/assets/posts/<slug>/` folder.** Git ignores it.
- **Saving to a protected branch in GitHub mode** is caught (`BRANCH_PROTECTION_RULE_VIOLATION`): the UI says "Changes must be made via pull request to this branch. Create a new branch to save changes." On a non-default branch it shows a "Create pull request" button linking to `<repo>/pull/new/<branch>`. It cannot merge.
- **`previewUrl`** adds an external-link icon next to Save in every storage mode. `{slug}` and `{branch}` are substituted.
- **Astro 7 allows one `astro dev` per project** and records it in `.astro/dev.json`; a second one exits with "Another astro dev server is already running". scripts/open-editor.mjs reads that file to reuse a running server.
