// Content may contain "[TBD: …]" markers for facts Sean has not supplied yet.
// Pages render them highlighted (mark.tbd) so they are impossible to miss. Also the other
// plain-text conventions of content fields: links, `code` spans, "- " lists, run-in lead
// sentences.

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

export type InlinePart =
  | TextPart
  | { kind: 'code'; value: string }
  | { kind: 'link'; value: string; href: string };

// "[text](/path/)" or "[text](https://…)". Other targets stay plain text, so a typo can't
// become a javascript: or relative link.
const LINK = /\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)/g;

// `name`: an identifier or command, set in the code face so it doesn't break at its hyphens.
const CODE = /`([^`\n]+)`/g;

/** Text, placeholders and `code` spans, in order. */
function splitCode(input: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of input.matchAll(CODE)) {
    parts.push(...splitPlaceholders(input.slice(last, match.index)), { kind: 'code', value: match[1] ?? '' });
    last = match.index + match[0].length;
  }
  parts.push(...splitPlaceholders(input.slice(last)));
  return parts;
}

/** Text, placeholders, `code` spans and Markdown-style links, in order. Link text is shown as written. */
export function splitInline(input: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of input.matchAll(LINK)) {
    const [whole, value = '', href = ''] = match;
    parts.push(...splitCode(input.slice(last, match.index)), { kind: 'link', value, href });
    last = match.index + whole.length;
  }
  parts.push(...splitCode(input.slice(last)));
  return parts;
}

/** True when a value has no placeholder in it, so it can stand as a result. */
export const isMeasured = (value: string) => splitPlaceholders(value).every((part) => part.kind === 'text');

/** A paragraph, or a run of lines that each start with "- ", which reads as a list. */
export type Block = { kind: 'paragraph'; text: string } | { kind: 'list'; items: string[] };

const LIST_ITEM = /^\s*- /;

/**
 * Splits multiline text into blocks on blank lines. A block whose every line starts with
 * "- " becomes a list, so a content field can set out parallel facts without markup.
 */
export function blocks(input: string): Block[] {
  return input
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p): Block => {
      const lines = p.split('\n');
      return lines.every((line) => LIST_ITEM.test(line))
        ? { kind: 'list', items: lines.map((line) => line.replace(LIST_ITEM, '').trim()) }
        : { kind: 'paragraph', text: p };
    });
}

/**
 * The first sentence of a passage and the rest, so a list of findings can set its lead
 * sentences as run-in heads. `rest` is empty when the passage is a single sentence.
 * A sentence ends at ".", "?" or "!" followed by a space and a capital, so "e.g. x" stays whole.
 */
export function leadSentence(text: string): { lead: string; rest: string } {
  const match = /^(.+?[.?!])\s+(?=[A-Z])/s.exec(text);
  return match?.[1] ? { lead: match[1], rest: text.slice(match[0].length) } : { lead: text, rest: '' };
}
