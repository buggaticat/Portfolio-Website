// Opens the blog editor (/keystatic) in the browser, starting the dev server first if it is not
// already running. "Open blog editor.cmd" at the repo root runs this on a double-click in Windows.
// Usage: node scripts/open-editor.mjs
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const port = 4321;
// 127.0.0.1, not localhost: the browser may otherwise reach a different server on [::1].
const editorUrl = `http://127.0.0.1:${port}/keystatic`;
const root = fileURLToPath(new URL('..', import.meta.url));
const astroBin = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url));

/**
 * Astro allows one dev server per project and records it in .astro/dev.json. If one is already
 * running (say `pnpm dev` on another port), a second `astro dev` refuses to start, so use it.
 */
function runningEditorUrl() {
  try {
    const { url } = JSON.parse(readFileSync(new URL('../.astro/dev.json', import.meta.url), 'utf8'));
    return typeof url === 'string' ? new URL('/keystatic', url).href : undefined;
  } catch {
    return undefined;
  }
}

/** 'editor' if the blog editor answers, 'other' if something else holds the port, 'none' if nothing does. */
async function probe(url = editorUrl) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return res.ok ? 'editor' : 'other';
  } catch {
    return 'none';
  }
}

async function waitForEditor() {
  for (const deadline = Date.now() + 120_000; Date.now() < deadline; ) {
    if ((await probe()) === 'editor') return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

function openBrowser(url) {
  const [command, args] =
    process.platform === 'win32'
      ? ['explorer.exe', [url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  spawn(command, args, { detached: true, stdio: 'ignore' }).unref();
}

for (const url of [runningEditorUrl(), editorUrl]) {
  if (url && (await probe(url)) === 'editor') {
    console.log(`The blog editor is already running. Opening ${url}`);
    openBrowser(url);
    process.exit(0);
  }
}
if ((await probe()) === 'other') {
  console.error(`Another program is using port ${port}, so the blog editor cannot start.`);
  console.error('Close the other program (or restart the computer) and try again.');
  process.exit(1);
}

if (!existsSync(astroBin)) {
  console.log('First run: installing what the site needs. This takes a minute or two...');
  // `shell` lets Windows find pnpm.cmd; CI=true stops pnpm waiting on an interactive prompt.
  const code = await new Promise((resolve) => {
    const env = { ...process.env, CI: 'true' };
    spawn('pnpm install', { cwd: root, shell: true, stdio: 'inherit', env }).on('exit', resolve);
  });
  if (code !== 0 || !existsSync(astroBin)) {
    console.error('Installing failed. Is pnpm installed? See docs/how-to-blog.md.');
    process.exit(1);
  }
}

console.log('Starting the blog editor. Your browser will open when it is ready.');
console.log('Keep this window open while you write. Close it to stop the editor.\n');
// Astro's own progress lines are noise here; its errors still reach this window through stderr.
const server = spawn(process.execPath, [astroBin, 'dev', '--host', '127.0.0.1', '--port', String(port)], {
  cwd: root,
  stdio: ['ignore', 'ignore', 'inherit'],
});
server.on('exit', (code) => {
  console.error(`\nThe blog editor stopped (exit code ${code}).`);
  process.exit(code ?? 1);
});

if (await waitForEditor()) {
  console.log(`Ready: ${editorUrl}`);
  openBrowser(editorUrl);
} else {
  console.error(`The editor did not start within 2 minutes. Try opening ${editorUrl} yourself.`);
}
