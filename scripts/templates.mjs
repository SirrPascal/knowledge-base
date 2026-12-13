import { readFileSync } from 'node:fs';
import { slugify } from '../src/lib/urls.ts';
export const folders = {
  course: 'courses',
  module: 'modules',
  lesson: 'lessons',
  exercise: 'exercises',
  assessment: 'assessments',
  competency: 'competencies',
  evidence: 'evidence',
  note: 'knowledge',
  lab: 'labs',
  report: 'labs',
  project: 'projects',
  post: 'blog',
  path: 'journey',
  milestone: 'milestones',
  resource: 'resources',
};

export function createDraft(kind, title) {
  if (!Object.hasOwn(folders, kind)) throw Error('Unknown template');
  const slug = slugify(title);
  if (!slug || slug.length > 120)
    throw Error('Provide a shorter title containing letters or numbers.');
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Nairobi' }).format(new Date());
  const vars = { key: kind + '-' + slug, slug, date, title: JSON.stringify(title) };
  const text = readFileSync(
    new URL('../templates/' + kind + '.md', import.meta.url),
    'utf8',
  ).replace(/{{(\w+)}}/g, (_, key) => vars[key]);
  return { id: folders[kind] + '/' + slug + '.md', text };
}
