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
    description: 'A formula inside a sentence',
    schema: { tex: requiredText('LaTeX, e.g. \\hat{y}_i') },
    ContentView: ({ value }) => value.tex || 'empty formula',
  }),
  Equation: block({
    label: 'Equation (display)',
    description: 'A formula on its own line',
    schema: { tex: requiredText('LaTeX', true) },
    ContentView: ({ value }) => value.tex || 'empty formula',
  }),
};

export default config({
  // Phase 9 switches production to { kind: 'github', repo: … } once the repo exists.
  storage: { kind: 'local' },
  ui: {
    brand: { name: 'Sean Yong' },
    navigation: { Write: ['posts'], 'Site content': ['projects', 'profile'] },
  },

  singletons: {
    profile: singleton({
      label: 'Profile (home page)',
      path: 'src/content/profile',
      format: { data: 'yaml' },
      schema: {
        name: requiredText('Name'),
        headline: requiredText('Headline (one sentence)', true),
        // Shown under the headline as "Based in …  Graduating …  Available for …".
        location: requiredText('Based in, e.g. Singapore'),
        graduation: requiredText('Graduating, e.g. 2029'),
        availability: requiredText('Available for, e.g. internships from May 2027'),
        lookingFor: requiredText('Looking for: the roles you want', true),
        // Home sets these numbers large. Values come from the project, so a re-run updates Home too.
        selectedResult: fields.object(
          {
            project: fields.relationship({
              label: 'Project',
              collection: 'projects',
              validation: { isRequired: true },
            }),
            metrics: fields.array(requiredText('Metric, e.g. AUROC'), {
              label: 'Metrics to show (one or two)',
              description:
                "Named as in the project's evaluation; the start of the name is enough (Recall matches Recall (fake)). Rows that are not measured yet are left out.",
              itemLabel: (p) => p.value,
              validation: { length: { min: 1, max: 2 } },
            }),
            // A number set large travels without its card, so its main caveat travels with it.
            note: fields.text({
              label: 'Caveat (optional)',
              description:
                "One or two sentences on what could make the number misleading. Keep it in line with the project's Limitations. Shown in small type under the result.",
              multiline: true,
            }),
          },
          { label: 'Selected result on the home page' },
        ),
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
        about: requiredText(
          'About page bio (blank line between paragraphs; [text](/projects/slug/) makes a link)',
          true,
        ),
        links: fields.object({
          github: fields.url({ label: 'GitHub', validation: { isRequired: true } }),
          linkedin: fields.url({ label: 'LinkedIn', validation: { isRequired: true } }),
          readingList: fields.url({
            label: 'Papers I’m reading (GitHub repo)',
            validation: { isRequired: true },
          }),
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
        // Multiline project fields render through Paragraphs: a blank line starts a paragraph,
        // and a block of lines that each start with "- " becomes a list. In every text field,
        // `backticks` set an identifier or command as code.
        data: requiredText(
          'Data (blank line between paragraphs; lines starting with "- " make a list; `backticks` mark code)',
          true,
        ),
        method: requiredText(
          'Method (blank line between paragraphs; lines starting with "- " make a list; `backticks` mark code)',
          true,
        ),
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
        // A binary classifier's test-set counts, typeset as a table under Evaluation. A conditional
        // rather than four optional numbers, so a half-filled matrix can't be saved.
        confusion: fields.conditional(
          fields.checkbox({ label: 'Has a confusion matrix (binary classifiers)', defaultValue: false }),
          {
            true: fields.object({
              negative: requiredText('Negative class, e.g. Real'),
              positive: requiredText('Positive class, e.g. Fake'),
              tn: fields.integer({ label: 'True negatives', validation: { isRequired: true, min: 0 } }),
              fp: fields.integer({ label: 'False positives', validation: { isRequired: true, min: 0 } }),
              fn: fields.integer({ label: 'False negatives', validation: { isRequired: true, min: 0 } }),
              tp: fields.integer({ label: 'True positives', validation: { isRequired: true, min: 0 } }),
              caption: requiredText('Caption: test set and threshold', true),
            }),
            false: fields.empty(),
          },
        ),
        // One component's effect: each row is a base setting scored without and with it.
        // Shown only when it has rows.
        ablation: fields.object(
          {
            component: fields.text({ label: 'Component ablated, e.g. CLIP text' }),
            metric: fields.text({ label: 'Metric, e.g. Best validation AUROC' }),
            note: fields.text({
              label:
                'What it shows and what it can’t (blank line between paragraphs; "- " lines make a list)',
              multiline: true,
            }),
            rows: fields.array(
              fields.object({
                base: requiredText('Base setting, e.g. ViT + EfficientNet'),
                without: fields.object({
                  value: fields.text({ label: 'Result without (blank if not run)' }),
                  runs: fields.integer({ label: 'Runs behind it' }),
                }),
                with: fields.object({
                  value: fields.text({ label: 'Result with (blank if not run)' }),
                  runs: fields.integer({ label: 'Runs behind it' }),
                }),
              }),
              { label: 'Rows', itemLabel: (p) => p.fields.base.value },
            ),
          },
          { label: 'Ablation (optional)' },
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
      columns: ['title', 'date', 'draft'],
      previewUrl: '/blog/{slug}',
      schema: {
        title: fields.slug({
          name: { label: 'Title', validation: { length: { min: 1 } } },
          slug: {
            label: 'Web address',
            description: 'Filled in from the title. The post will live at /blog/<this>.',
          },
        }),
        date: fields.date({
          label: 'Date',
          description: 'Starts as today.',
          defaultValue: { kind: 'today' },
          validation: { isRequired: true },
        }),
        summary: fields.text({
          label: 'Summary',
          description: 'One or two sentences. Shown in the blog list and under the title.',
          multiline: true,
          validation: { length: { min: 1 } },
        }),
        draft: fields.checkbox({
          label: 'Draft',
          description: 'Ticked means hidden from the site. Untick it to preview the post or put it live.',
          defaultValue: true,
        }),
        tag: fields.conditional(
          fields.select({
            label: 'Kind of post',
            description: 'Paper notes asks for the paper’s details below.',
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
              authors: fields.text({
                label: 'Authors',
                description: 'e.g. Dosovitskiy et al.',
                validation: { length: { min: 1 } },
              }),
              year: fields.integer({ label: 'Year published', validation: { isRequired: true } }),
              url: fields.url({
                label: 'Link to the paper',
                description: 'arXiv or the publisher’s page, starting with https://',
                validation: { isRequired: true },
              }),
            }),
            project: fields.empty(),
            interviews: fields.empty(),
          },
        ),
        project: fields.relationship({
          label: 'Related project',
          description: 'Optional. Links the post and the project to each other.',
          collection: 'projects',
        }),
        body: fields.mdx({
          label: 'Body',
          options: {
            // The page title is the only h1, so body headings start at h2.
            heading: [2, 3, 4],
            image: {
              directory: 'src/assets/posts',
              publicPath: '../../assets/posts/',
              schema: {
                alt: fields.text({
                  label: 'Alt text',
                  description: 'Describe the image for readers who can’t see it.',
                }),
                title: fields.text({ label: 'Caption on hover (optional)' }),
              },
            },
          },
          components: mathComponents,
        }),
      },
    }),
  },
});
