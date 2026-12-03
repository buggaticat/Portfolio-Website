// @ts-check
// `pnpm placeholders`: Sean's to-do list. Prints every [TBD…] left in src/content.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { findPlaceholders } from './lib/find-placeholders.ts';

const root = 'src/content';
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => path.join(d.parentPath, d.name).split(path.sep).join('/'))
  .sort();

let total = 0;
let fileCount = 0;
for (const file of files) {
  const found = findPlaceholders(readFileSync(file, 'utf8'));
  if (found.length === 0) continue;
  total += found.length;
  fileCount += 1;
  console.log(`\n${file} (${found.length})`);
  const width = `${file}:${found.at(-1)?.line}`.length;
  for (const p of found) console.log(`  ${`${file}:${p.line}`.padEnd(width)}  ${p.text}`);
}

console.log(
  total === 0
    ? 'No placeholders left in src/content.'
    : `\n${total} placeholder${total === 1 ? '' : 's'} in ${fileCount} file${fileCount === 1 ? '' : 's'}. ` +
        'Replace each [TBD…] in /keystatic or in the file itself.',
);
