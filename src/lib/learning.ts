export const parentKinds: Record<string, string> = {
  courses: 'journey',
  modules: 'courses',
  lessons: 'modules',
  exercises: 'lessons',
  assessments: 'exercises',
  evidence: 'competencies',
};
export function ancestors(path: string) {
  return path.split('/').map((_, i, a) => a.slice(0, i + 1).join('/'));
}
export function branch(note: { topic: string; subtopic?: string }) {
  return [note.topic, note.subtopic].filter(Boolean).join('/');
}
export const learningKinds = Object.keys(parentKinds).concat('competencies');
export const relationTypes = [
  'prerequisite',
  'concept',
  'application',
  'reading',
  'implementation',
  'assessment',
  'contribution',
] as const;
export interface LearningRecord {
  collection: string;
  data: {
    key: string;
    parent?: string;
    order?: number;
    planned?: string[];
    complete?: boolean;
    verified?: boolean;
    independent?: boolean;
  };
}
export function sequence<T extends LearningRecord>(entries: T[]) {
  const groups = Map.groupBy(
    entries.filter((e) => e.data.parent),
    (e) => e.data.parent!,
  );
  for (const group of groups.values())
    group.sort(
      (a, b) => (a.data.order ?? 0) - (b.data.order ?? 0) || a.data.key.localeCompare(b.data.key),
    );
  const children = (key: string) => groups.get(key) ?? [];
  function descendants(key: string): T[] {
    return children(key).flatMap((item) => [item, ...descendants(item.data.key)]);
  }
  return { children, descendants };
}
export function progress(records: LearningRecord[]) {
  const of = (c: string) => records.filter((r) => r.collection === c);
  const done = (c: string) => of(c).filter((e) => e.data.complete).length;
  const verified = of('evidence').filter((e) => e.data.verified);
  const count = (rows: LearningRecord[]) => new Set(rows.map((e) => e.data.parent)).size;
  const available = of('lessons').length;
  return {
    available,
    total: available + records.reduce((n, r) => n + (r.data.planned?.length ?? 0), 0),
    lessons: done('lessons'),
    exercises: done('exercises'),
    assessments: done('assessments'),
    demonstrated: count(verified),
    independent: count(verified.filter((v) => v.data.independent)),
  };
}
