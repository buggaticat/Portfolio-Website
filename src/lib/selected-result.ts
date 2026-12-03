// The one result Home sets large. It is read from content, so it follows edits made in
// Keystatic, and only measured values qualify: a [TBD] is never shown as a result.
import type { Project } from './content';
import { splitPlaceholders } from './placeholders';

type EvaluationRow = Project['evaluation'][number];

export type SelectedResult = {
  slug: string;
  title: string;
  /** Every row was measured on this test set, so the block names it once. */
  testSet: string;
  rows: EvaluationRow[];
};

/** Four numbers fit one line, or two by two on a phone. More is a table, and the project page has it. */
const maxRows = 4;

const isMeasured = (value: string) => splitPlaceholders(value).every((part) => part.kind === 'text');

/**
 * The first featured project, in `order`, with a measured evaluation row. That row is the
 * headline; the result is up to four measured rows on the headline's test set.
 */
export function selectResult(
  projects: readonly Pick<Project, 'slug' | 'title' | 'featured' | 'evaluation'>[],
): SelectedResult | undefined {
  for (const { slug, title, featured, evaluation } of projects) {
    if (!featured) continue;
    const measured = evaluation.filter((row) => isMeasured(row.value));
    const headline = measured[0];
    if (!headline) continue;
    const rows = measured.filter((row) => row.testSet === headline.testSet).slice(0, maxRows);
    return { slug, title, testSet: headline.testSet, rows };
  }
  return undefined;
}
