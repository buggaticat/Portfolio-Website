// The only place pages get content from. Types are derived from keystatic.config.ts.
import { createReader } from '@keystatic/core/reader';
import keystaticConfig from '../../keystatic.config';

const reader = createReader(process.cwd(), keystaticConfig);

type ProfileEntry = NonNullable<Awaited<ReturnType<typeof reader.singletons.profile.read>>>;
type ProjectEntry = NonNullable<Awaited<ReturnType<typeof reader.collections.projects.read>>>;
type PostEntry = NonNullable<Awaited<ReturnType<typeof reader.collections.posts.read>>>;

export type Profile = ProfileEntry;
export type Project = ProjectEntry & { slug: string };
/** Post metadata. The MDX body is compiled by Astro's `posts` collection (src/content.config.ts). */
export type Post = Omit<PostEntry, 'body'> & { slug: string };
export type PostTag = Post['tag']['discriminant'];

export async function getProfile(): Promise<Profile> {
  const profile = await reader.singletons.profile.read();
  if (!profile) throw new Error('profile not found at src/content/profile.yaml');
  return profile;
}

/** All projects, sorted by `order`. Throws if the content breaks an invariant. */
export async function getProjects(): Promise<Project[]> {
  const { projects } = await loadChecked();
  return projects;
}

/** Published posts (drafts excluded), newest first. */
export async function getPosts(): Promise<Post[]> {
  const { posts } = await loadChecked();
  return posts.filter((p) => !p.draft);
}

let checked: Promise<{ projects: Project[]; posts: Post[] }> | undefined;

function loadChecked() {
  // astro dev keeps this module alive across Keystatic saves, so re-read every time there.
  // `env` is undefined when plain Node imports this module (Playwright's route list).
  if (import.meta.env?.DEV) checked = undefined;
  checked ??= (async () => {
    const [projectEntries, postEntries] = await Promise.all([
      reader.collections.projects.all(),
      reader.collections.posts.all(),
    ]);
    const projects = projectEntries
      .map(({ slug, entry }) => ({ ...entry, slug }))
      .sort((a, b) => a.order - b.order);
    const posts = postEntries
      .map(({ slug, entry }) => {
        const { body: _body, ...meta } = entry;
        return { ...meta, slug };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
    const errors = findContentErrors(projects, posts);
    if (errors.length > 0) {
      throw new Error(`content invariants broken:\n- ${errors.join('\n- ')}`);
    }
    return { projects, posts };
  })();
  return checked;
}

type ProjectFacts = Pick<Project, 'slug' | 'featured' | 'evaluation'>;
type PostFacts = Pick<Post, 'slug' | 'project'>;

/** Pure invariant check (PLAN.md §5). Returns one message per broken rule. */
export function findContentErrors(projects: ProjectFacts[], posts: PostFacts[]): string[] {
  const errors: string[] = [];
  const slugs = new Set(projects.map((p) => p.slug));
  for (const p of projects) {
    if (p.featured && p.evaluation.length === 0) {
      errors.push(`project "${p.slug}" is featured but has no evaluation rows`);
    }
  }
  for (const post of posts) {
    if (post.project && !slugs.has(post.project)) {
      errors.push(`post "${post.slug}" links to project "${post.project}", which does not exist`);
    }
  }
  return errors;
}
