import { validatePublication } from './publication.ts';
import { parentKinds } from './learning.ts';
interface RecordEntry {
  collection: string;
  data: {
    key: string;
    slug: string;
    draft: boolean;
    related: string[];
    path?: string;
    parent?: string;
    order?: number;
    visibility?: string;
    skills?: string[];
    prerequisites?: string[];
    relations?: { target: string; type: string }[];
    description?: string;
    source?: string;
    published: Date;
    updated: Date;
  };
}
export function validate<T extends RecordEntry>(entries: T[], showDrafts = false) {
  const exposed = (e: T) => !e.data.draft && (e.data.visibility ?? 'public') === 'public';
  validatePublication(entries.filter((e) => e.collection === 'blog'));
  const positions = new Set<string>();
  const keys = new Map<string, T>(),
    routes = new Set<string>();
  for (const entry of entries) {
    const { key, slug, published, updated } = entry.data;
    const route = entry.collection + '/' + slug;
    if (
      !entry.data.draft &&
      (entry.data.description === 'Draft for review. Replace this summary.' ||
        entry.data.source === 'https://example.org/')
    )
      throw Error('Replace template placeholders on ' + key);
    if (keys.has(key)) throw Error('Duplicate key ' + key);
    if (
      routes.has(route) ||
      route === 'knowledge/domains' ||
      route === 'knowledge/topics' ||
      route === 'blog/archive'
    )
      throw Error('Duplicate or reserved slug ' + route);
    if (updated < published) throw Error('Update before publication on ' + key);
    keys.set(key, entry);
    routes.add(route);
  }
  for (const entry of entries) {
    const { data, collection } = entry;
    if (parentKinds[collection]) {
      const expected = parentKinds[collection];
      if (!data.parent || keys.get(data.parent)?.collection !== expected)
        throw Error('Invalid parent for ' + data.key);
      const id = data.parent + ':' + data.order;
      if (exposed(entry) && data.order && positions.has(id))
        throw Error('Duplicate sequence ' + id);
      if (exposed(entry) && data.order) positions.add(id);
    }
    for (const id of data.skills ?? [])
      if (keys.get(id)?.collection !== 'competencies') throw Error('Unknown competency ' + id);
    for (const key of [
      ...data.related,
      ...(data.prerequisites ?? []),
      ...(data.relations ?? []).map((r) => r.target),
      ...(data.skills ?? []),
      ...([data.path, data.parent].filter(Boolean) as string[]),
    ]) {
      const target = keys.get(key);
      if (!target || key === data.key || (exposed(keys.get(data.key)!) && !exposed(target)))
        throw Error('Missing, self or unpublished reference from ' + data.key + ' to ' + key);
    }
    if (collection === 'milestones' && keys.get(data.path!)?.collection !== 'journey')
      throw Error('Invalid path for ' + data.key);
  }
  const seen = new Set<string>(),
    stack = new Set<string>();
  function walk(key: string) {
    if (stack.has(key)) throw Error('Circular prerequisite ' + key);
    if (seen.has(key)) return;
    stack.add(key);
    const d = keys.get(key)!.data;
    for (const next of [
      ...(d.prerequisites ?? []),
      ...(d.relations ?? []).filter((r) => r.type === 'prerequisite').map((r) => r.target),
    ])
      walk(next);
    stack.delete(key);
    seen.add(key);
  }
  keys.forEach((_, k) => walk(k));
  return entries.filter(
    (e) => exposed(e) || (showDrafts && (e.data.visibility ?? 'public') === 'public'),
  );
}
