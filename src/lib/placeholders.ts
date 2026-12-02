// Content may contain "[TBD: …]" markers for facts Sean has not supplied yet.
// Pages render them highlighted (mark.tbd) so they are impossible to miss.

export type TextPart = { kind: 'text'; value: string } | { kind: 'tbd'; value: string };

const TBD = /\[TBD[^\]]*\]/g;

export function splitPlaceholders(input: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of input.matchAll(TBD)) {
    if (match.index > last) parts.push({ kind: 'text', value: input.slice(last, match.index) });
    parts.push({ kind: 'tbd', value: match[0] });
    last = match.index + match[0].length;
  }
  if (last < input.length) parts.push({ kind: 'text', value: input.slice(last) });
  return parts;
}

/** Splits multiline text into paragraphs on blank lines. */
export function paragraphs(input: string): string[] {
  return input
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}
