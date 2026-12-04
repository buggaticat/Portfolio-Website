# How to write a blog post

You write posts in the editor, which works like a word processor in your browser, and the website updates from what you save. You don't need any code.

## 1. Open the editor

Double-click **`Open blog editor.cmd`** in the `Portfolio Website` folder.

A black window opens and says "Starting the blog editor". After 10 to 30 seconds your browser opens the editor at `http://127.0.0.1:4321/keystatic`.

- **Keep the black window open** while you write. Closing it stops the editor.
- If the editor is already running, double-clicking again just opens the browser tab.

## 2. Start a post

Click **Blog posts** in the left sidebar, then **Add** at the top right.

Fill in the panel on the right:

| Field                      | What to put                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Title**                  | The post's title. **Web address** fills itself in from it. Change it only if you want a shorter link.                          |
| **Date**                   | Starts as today.                                                                                                               |
| **Summary**                | One or two sentences. They show in the blog list and under the title.                                                          |
| **Draft**                  | Leave it ticked while you write. A ticked post is hidden from the site.                                                        |
| **Kind of post**           | Paper notes, Project write-up or Interviews. **Paper notes** asks for the paper's title, authors, year and link.                |
| **Related project**        | Optional. Pick a project and the post appears on that project's page too.                                                      |

Fields with a red `*` must be filled in. If you miss one, it turns red when you save, with a message underneath.

## 3. Write

Type in the big area on the left. **Press `/`** on an empty line to open a menu of everything you can add:

- **Heading 2, 3, 4.** Section headings. The title is already the biggest heading, so the body starts at Heading 2.
- **Bullet list, Ordered list, Blockquote, Table, Divider.**
- **Code block.** Type or paste the code. The small empty box that appears under the block is the language: type `python` (or `bash`, `ts`, ...) for colour highlighting.
- **Image.** Pick a file from your computer. Then click the image, click the pencil, and fill in **Alt text**: one sentence describing the image for readers who can't see it.
- **Math (inline)** and **Equation (display)**, see below.

Bold, italic and links are on the toolbar at the top.

### Maths

Maths is written in LaTeX, without dollar signs.

- **A formula inside a sentence:** type `/`, choose **Math (inline)**. A small box saying "empty formula" appears. Click it, click the pencil, type the LaTeX (for example `\hat{y}_i = \sigma(x_i)`) and click **Done**.
- **A formula on its own line:** on an empty line type `/`, choose **Equation (display)**, click **Edit** on the box, type the LaTeX and click **Done**.

The editor shows the LaTeX source. You see the typeset formula when you preview (step 5).

Two things to know:

- **Don't type `$...$` straight into the text.** It will not become a formula, and the editor changes the backslashes. Always use Math or Equation.
- **To keep writing after a formula,** click just to the right of an inline formula, or just below an equation. If you click *on* a formula and start typing, you replace it. `Ctrl+Z` brings it back.

## 4. Save

Click **Create** at the top right (it says **Save** after the first time). Your post is saved on this computer. You can close the browser and come back later; the post will be in the **Blog posts** list.

## 5. Preview

The preview shows the post exactly as visitors will see it, with formulas typeset.

1. Untick **Draft** and click **Save**. Nothing goes on the internet yet (see step 6).
2. Click the **arrow-out-of-a-box icon** just left of **Save**. The post opens in a new tab at `/blog/<web address>`.
3. Keep editing in the editor, save, and refresh the preview tab to see changes.

If the preview says "page not found", the post is still ticked as Draft.

## 6. Publish

**For now** the editor saves to the files on this computer, and the live website only changes when those files reach GitHub. Until the editor is set up on the live site (below), ask Claude: *"Publish my new blog post"*. Claude puts it through the site's normal checks and it goes live once they pass.

To take a post down later, tick **Draft** again and publish. To delete a post for good, open it and click the bin icon at the top.

## Later: writing on the live website

Once the site is deployed, the plan (PLAN.md §4) is that you open `https://<your site>/keystatic`, log in with GitHub, and write there from any computer. No black window, no Claude needed.

There is one catch. `main`, the branch the live site is built from, is protected: changes only land through a pull request with green checks. When the editor tries to save straight to `main`, GitHub refuses it, and the editor says *"Changes must be made via pull request to this branch. Create a new branch to save changes."* That message comes from Keystatic itself (version 0.6.10).

**Recommended: one branch per post, merged on GitHub.** This keeps the checks that catch a broken formula or a missing image before visitors see them, and it needs only one small change to the editor's settings: switch it to GitHub mode with `branchPrefix: 'post/'`. Then publishing a post looks like this:

1. In the live editor, click the branch menu in the sidebar, choose **New branch** and name it after the post, for example `post/auroc-notes`.
2. Write and save as usual. Every save is stored on that branch, and Vercel builds a preview copy of the site from it.
3. Click **Create pull request** in the editor. GitHub opens. Click **Create pull request** again.
4. Wait a few minutes for the checks to turn green, then click **Squash and merge**. The live site updates about a minute later.

No one else has to approve: the repo requires green checks but zero reviews, so you merge your own pull request. One setting to change at the same time: the protection does not apply to admins today, so a save from your (admin) account might slip straight onto `main` without checks. Ticking *Do not allow bypassing the above settings* in the branch protection closes that gap.

**Optional:** if you turn on *Allow auto-merge* in the repo settings, step 4 becomes a single **Enable auto-merge** click right after opening the pull request, and GitHub merges it by itself once the checks pass.

**Not recommended:** exempting the editor from the protection so it saves straight to `main`. That is one fewer step, but a post with a broken formula or a missing image would then go live without any checks.

This is not set up yet. It is part of the deploy step (PLAN.md §8, phase 9), which waits for your go-ahead.

## If something goes wrong

| What you see                                                    | What to do                                                                                                       |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| The black window says *"Another program is using port 4321"*    | Close other programs that might run a local website, or restart the computer, then double-click again.            |
| The black window closes straight away or shows an error         | Take a screenshot of the window and send it to Claude.                                                            |
| **Create** or **Save** does nothing and some fields turn red    | Fill in the red fields. With *Paper notes*, the paper's details are required.                                     |
| The post shows "empty formula", highlighted                           | A Math or Equation box was added but never filled in. Click it in the editor, then the pencil or **Edit**.        |
| A formula shows its LaTeX source, highlighted, on the page             | The LaTeX has a typo. Fix it in the editor; the rest of the post is unaffected.                                   |
