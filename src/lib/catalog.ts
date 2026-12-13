import { ancestors, branch, sequence } from './learning';
import { getCollection, type CollectionEntry } from 'astro:content';
import { sections, type Section } from './schemas';
import { validate } from './validation';
import taxonomy from '../config/taxonomy.json';
export type Entry = CollectionEntry<Section>;
export const labels: Record<Section, string> = {
  courses: 'Courses',
  modules: 'Modules',
  lessons: 'Lessons',
  exercises: 'Exercises',
  assessments: 'Assessments',
  competencies: 'Competencies',
  evidence: 'Evidence',
  knowledge: 'Knowledge',
  journey: 'Learning journey',
  labs: 'Labs',
  projects: 'Projects',
  blog: 'Blog',
  resources: 'Resources',
  milestones: 'Milestones',
};
export const domains: Record<string, string> = taxonomy.domains;
export const titleCase = (slug: string) =>
  slug
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replaceAll(' And ', ' and ')
    .replace(/\bIos\b/g, 'IOS');
export const pathOf = (e: Entry) => e.collection + '/' + e.data.slug + '/';
export const domainPath = (domain: string) => 'knowledge/domains/' + domain + '/';
export const tagPath = (tag: string) => 'tags/' + tag + '/';
export const isPreview = import.meta.env.DEV && process.env.SHOW_DRAFTS === 'true';
let snapshot: ReturnType<typeof loadCatalog> | undefined;
export function catalog() {
  if (import.meta.env.DEV) return loadCatalog();
  return (snapshot ??= loadCatalog());
}
async function loadCatalog() {
  const raw = await Promise.all(sections.map((s) => getCollection(s)));
  const all = validate<Entry>(raw.flat(), isPreview).sort(
    (a, b) => +b.data.updated - +a.data.updated || a.data.title.localeCompare(b.data.title),
  );
  const of = <K extends Section>(section: K) =>
    all.filter((e): e is Extract<Entry, { collection: K }> => e.collection === section);
  const byKey = new Map(all.map((e) => [e.data.key, e]));
  const links = new Map<string, Set<Entry>>(all.map((e) => [e.data.key, new Set<Entry>()]));
  for (const e of all) {
    const targets = [
      ...e.data.related,
      ...e.data.prerequisites,
      ...e.data.skills,
      ...e.data.relations.map((r) => r.target),
    ];
    if ('parent' in e.data) targets.push(e.data.parent);
    if (e.collection === 'milestones') targets.push(e.data.path);
    for (const target of targets) {
      if (!byKey.has(target)) continue;
      links.get(e.data.key)!.add(byKey.get(target)!);
      links.get(target)!.add(e);
    }
  }
  const notes = of('knowledge'),
    paths = of('journey').sort((a, b) => a.data.order - b.data.order);
  const progress = Map.groupBy(of('milestones'), (m) => m.data.path);
  const milestones = (key: string) => progress.get(key) ?? [];
  const posts = of('blog').sort((a, b) => +b.data.published - +a.data.published);
  const chapters = [...notes].sort(
    (a, b) =>
      a.data.domain.localeCompare(b.data.domain) ||
      a.data.topic.localeCompare(b.data.topic) ||
      a.data.title.localeCompare(b.data.title),
  );
  const neighbors = new Map<string, (Entry | undefined)[]>();
  const tree = sequence(all);
  const lessons = of('courses').map((c) =>
    tree.descendants(c.data.key).filter((e) => e.collection === 'lessons'),
  );
  for (const group of [posts, chapters, ...lessons]) {
    group.forEach((entry, i) => neighbors.set(entry.data.key, [group[i - 1], group[i + 1]]));
  }
  const byDomain = Map.groupBy(chapters, (n) => n.data.domain);
  const tags = [...new Set(all.flatMap((e) => e.data.tags))].sort();
  const topics = (domain: string) => [
    ...new Set((byDomain.get(domain) ?? []).map((n) => n.data.topic)),
  ];
  const branches = (domain: string) =>
    [...new Set((byDomain.get(domain) ?? []).flatMap((n) => ancestors(branch(n.data))))].sort();
  return {
    ...tree,
    branches,
    all,
    of,
    notes,
    posts,
    neighbors,
    byDomain,
    paths,
    milestones,
    tags,
    topics,
    byKey,
    related: (e: Entry) => [...links.get(e.data.key)!],
  };
}
export type Catalog = Awaited<ReturnType<typeof catalog>>;
