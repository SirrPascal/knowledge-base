type Article = {
  data: {
    draft: boolean;
    visibility?: string;
    series?: string;
    part?: number;
    approved?: boolean;
    published: Date;
    updated: Date;
  };
};
export function validatePublication(posts: Article[], now = new Date()) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Nairobi' }).format(now);
  const order = new Set<string>();
  for (const { data: d } of posts) {
    if (d.draft || (d.visibility && d.visibility !== 'public')) continue;
    if (!d.approved) throw Error('Article needs explicit editorial approval');
    if (d.published.toISOString().slice(0, 10) > today)
      throw Error('Future article must remain a draft');
    if (Boolean(d.series) !== Boolean(d.part)) throw Error('Set both series and position');
    if (d.series) {
      const id = d.series + ':' + d.part;
      if (order.has(id)) throw Error('Duplicate series position ' + id);
      order.add(id);
    }
  }
}
export function seriesOf<T extends Article>(posts: T[], name: string) {
  return posts
    .filter(
      (p) =>
        !p.data.draft &&
        p.data.series === name &&
        (p.data.visibility ?? 'public') === 'public' &&
        p.data.approved,
    )
    .sort((a, b) => a.data.part! - b.data.part!);
}
