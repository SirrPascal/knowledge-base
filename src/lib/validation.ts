interface RecordEntry {
  collection: string;
  data: {
    key: string;
    slug: string;
    draft: boolean;
    related: string[];
    path?: string;
    description?: string;
    source?: string;
    published: Date;
    updated: Date;
  };
}
export function validate<T extends RecordEntry>(entries: T[], showDrafts = false) {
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
    if (routes.has(route) || route === 'knowledge/domains' || route === 'knowledge/topics')
      throw Error('Duplicate or reserved slug ' + route);
    if (updated < published) throw Error('Update before publication on ' + key);
    keys.set(key, entry);
    routes.add(route);
  }
  for (const { data, collection } of entries) {
    for (const key of data.related.concat(data.path ? [data.path] : [])) {
      const target = keys.get(key);
      if (!target || key === data.key || (!data.draft && target.data.draft))
        throw Error('Missing, self or unpublished reference from ' + data.key + ' to ' + key);
    }
    if (collection === 'milestones' && keys.get(data.path!)?.collection !== 'journey')
      throw Error('Invalid path for ' + data.key);
  }
  return entries.filter((entry) => showDrafts || !entry.data.draft);
}
