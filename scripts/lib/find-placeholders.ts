// Locates "[TBD…]" markers in a content file. The marker syntax itself comes from
// src/lib/placeholders.ts, the same function pages use to highlight them.
import { splitPlaceholders } from '../../src/lib/placeholders.ts';

export type Placeholder = {
  /** 1-based line the marker starts on. */
  line: number;
  /** The trimmed source line, continued to the marker's end if it wraps (YAML folds long text). */
  text: string;
};

export function findPlaceholders(source: string): Placeholder[] {
  const lines = source.split(/\r?\n/);
  const lineAt = (offset: number) => source.slice(0, offset).split('\n').length;
  const found: Placeholder[] = [];
  let offset = 0;
  for (const part of splitPlaceholders(source)) {
    if (part.kind === 'tbd') {
      const first = lineAt(offset);
      const last = lineAt(offset + part.value.length);
      const text = lines
        .slice(first - 1, last)
        .map((l) => l.trim())
        .join(' ');
      found.push({ line: first, text });
    }
    offset += part.value.length;
  }
  return found;
}
