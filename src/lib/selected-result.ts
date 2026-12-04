// The result Home sets large. The profile names the project and metrics; the values come from
// that project's evaluation, so a re-run edited in Keystatic updates Home too. Only measured
// values qualify: a [TBD] is never shown as a result.
import type { Profile, Project } from './content';
import { splitPlaceholders } from './placeholders';

type EvaluationRow = Project['evaluation'][number];

export type SelectedResult = {
  slug: string;
  title: string;
  /** The test set of the first row; the others are measured on it too (see the project page). */
  testSet: string;
  rows: EvaluationRow[];
};

const isMeasured = (value: string) => splitPlaceholders(value).every((part) => part.kind === 'text');

/** "Recall" names "Recall" and "Recall (fake)", but not "Recall@5". */
const names = (name: string, metric: string) => metric === name || metric.startsWith(`${name} `);

/**
 * The measured rows the profile names, in the profile's order. Undefined when none is measured
 * yet, so Home shows no block rather than an empty one.
 */
export function selectResult(
  choice: Pick<Profile['selectedResult'], 'project' | 'metrics'>,
  projects: readonly Pick<Project, 'slug' | 'title' | 'evaluation'>[],
): SelectedResult | undefined {
  const project = projects.find((p) => p.slug === choice.project);
  if (!project) throw new Error(`selected result names project "${choice.project}", which does not exist`);
  const rows = choice.metrics.flatMap((name) => {
    const row = project.evaluation.find((r) => names(name, r.metric) && isMeasured(r.value));
    return row ? [row] : [];
  });
  const [first] = rows;
  if (!first) return undefined;
  return { slug: project.slug, title: project.title, testSet: first.testSet, rows };
}
