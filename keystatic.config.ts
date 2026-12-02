// Single source of truth for content shapes (PLAN.md §5). Pages read typed data
// through src/lib/content.ts; nothing else should redeclare these fields.
import { collection, config, fields, singleton } from '@keystatic/core';
import { block, inline } from '@keystatic/core/content-components';

const requiredText = (label: string, multiline = false) =>
  fields.text({ label, multiline, validation: { length: { min: 1 } } });

// Keystatic's MDX serializer escapes `_`, `*`, `\` in plain text, which corrupts
// `$…$` LaTeX. Math therefore lives in component props, which are stored verbatim
// (verified by scripts/keystatic-roundtrip.mjs; see notes/keystatic-mdx-roundtrip.md).
// ContentView shows the LaTeX source in the editor instead of a bare chip.
const mathComponents = {
  Math: inline({
    label: 'Math (inline)',
    schema: { tex: requiredText('LaTeX, e.g. \\hat{y}_i') },
    ContentView: ({ value }) => value.tex || 'empty formula',
  }),
  Equation: block({
    label: 'Equation (display)',
    schema: { tex: requiredText('LaTeX', true) },
    ContentView: ({ value }) => value.tex || 'empty formula',
  }),
};

export default config({
  // Phase 9 switches production to { kind: 'github', repo: … } once the repo exists.
  storage: { kind: 'local' },
  ui: { brand: { name: 'Sean Yong' } },

  singletons: {
    profile: singleton({
      label: 'Profile (home model card)',
      path: 'src/content/profile',
      format: { data: 'yaml' },
      schema: {
        name: requiredText('Name'),
        headline: requiredText('Headline (one sentence)', true),
        intendedUse: requiredText('Intended use: what roles you want', true),
        researchInterests: fields.array(requiredText('Interest'), {
          label: 'Research interests',
          itemLabel: (p) => p.value,
        }),
        education: fields.array(
          fields.object({
            school: requiredText('School'),
            degree: requiredText('Degree'),
            years: requiredText('Years, e.g. 2025–2029'),
            notes: fields.array(requiredText('Note'), { label: 'Notes', itemLabel: (p) => p.value }),
          }),
          { label: 'Education', itemLabel: (p) => p.fields.school.value },
        ),
        coursework: fields.array(requiredText('Course'), {
          label: 'Relevant coursework',
          itemLabel: (p) => p.value,
        }),
        certifications: fields.array(requiredText('Certification'), {
          label: 'Certifications',
          itemLabel: (p) => p.value,
        }),
        skills: fields.array(
          fields.object({
            group: requiredText('Group'),
            items: fields.array(requiredText('Skill'), { label: 'Skills', itemLabel: (p) => p.value }),
          }),
          { label: 'Skills', itemLabel: (p) => p.fields.group.value },
        ),
        languages: fields.array(requiredText('Language'), {
          label: 'Spoken languages',
          itemLabel: (p) => p.value,
        }),
        limitations: requiredText('Limitations (honest, one or two lines)', true),
        about: requiredText('About page bio (blank line between paragraphs)', true),
        links: fields.object({
          github: fields.url({ label: 'GitHub', validation: { isRequired: true } }),
          linkedin: fields.url({ label: 'LinkedIn', validation: { isRequired: true } }),
        }),
      },
    }),
  },

  collections: {
    projects: collection({
      label: 'Projects',
      slugField: 'title',
      path: 'src/content/projects/*',
      format: { data: 'yaml' },
      columns: ['title', 'kind'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        kind: fields.select({
          label: 'Kind',
          options: [
            { label: 'Project', value: 'project' },
            { label: 'Competition', value: 'competition' },
          ],
          defaultValue: 'project',
        }),
        when: requiredText('When, e.g. Aug 2026'),
        order: fields.integer({ label: 'Order (1 = first)', validation: { isRequired: true } }),
        featured: fields.checkbox({ label: 'Show on home page', defaultValue: false }),
        outcome: fields.text({ label: 'Outcome (competitions), e.g. Finalist' }),
        stack: fields.array(requiredText('Tool'), { label: 'Stack', itemLabel: (p) => p.value }),
        summary: requiredText('Summary (one or two sentences)', true),
        intendedUse: requiredText('Intended use', true),
        data: requiredText('Data', true),
        method: requiredText('Method', true),
        figure: fields.image({
          label: 'Figure (architecture diagram, ROC curve…)',
          directory: 'src/assets/projects',
          publicPath: '../../assets/projects/',
        }),
        figureAlt: fields.text({ label: 'Figure alt text (what the figure shows, for screen readers)' }),
        figureCaption: fields.text({ label: 'Figure caption' }),
        evaluation: fields.array(
          fields.object({
            metric: requiredText('Metric'),
            value: requiredText('Value'),
            testSet: requiredText('Test set'),
            baseline: fields.text({ label: 'Baseline (optional)' }),
          }),
          { label: 'Evaluation', itemLabel: (p) => `${p.fields.metric.value}: ${p.fields.value.value}` },
        ),
        limitations: fields.array(requiredText('Limitation', true), {
          label: 'Limitations and failure cases',
          itemLabel: (p) => p.value,
        }),
        next: fields.array(requiredText('Next step', true), {
          label: "What I'd try next",
          itemLabel: (p) => p.value,
        }),
        links: fields.array(
          fields.object({
            kind: fields.select({
              label: 'Kind',
              options: [
                { label: 'Code', value: 'repo' },
                { label: 'Demo', value: 'demo' },
                { label: 'Write-up', value: 'writeup' },
              ],
              defaultValue: 'repo',
            }),
            href: fields.url({ label: 'URL', validation: { isRequired: true } }),
          }),
          { label: 'Links', itemLabel: (p) => p.fields.href.value ?? '' },
        ),
      },
    }),

    posts: collection({
      label: 'Blog posts',
      slugField: 'title',
      path: 'src/content/posts/*',
      entryLayout: 'content',
      format: { contentField: 'body' },
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
        summary: requiredText('Summary (shown in the post list)', true),
        draft: fields.checkbox({
          label: 'Draft (hidden from the site)',
          defaultValue: true,
        }),
        tag: fields.conditional(
          fields.select({
            label: 'Type',
            options: [
              { label: 'Paper notes', value: 'paper' },
              { label: 'Project write-up', value: 'project' },
              { label: 'Interviews', value: 'interviews' },
            ],
            defaultValue: 'paper',
          }),
          {
            paper: fields.object({
              paperTitle: requiredText('Paper title'),
              authors: requiredText('Authors, e.g. Dosovitskiy et al.'),
              year: fields.integer({ label: 'Year', validation: { isRequired: true } }),
              url: fields.url({ label: 'Paper URL (arXiv…)', validation: { isRequired: true } }),
            }),
            project: fields.empty(),
            interviews: fields.empty(),
          },
        ),
        project: fields.relationship({ label: 'Related project (optional)', collection: 'projects' }),
        body: fields.mdx({
          label: 'Body',
          options: {
            image: { directory: 'src/assets/posts', publicPath: '../../assets/posts/' },
          },
          components: mathComponents,
        }),
      },
    }),
  },
});
