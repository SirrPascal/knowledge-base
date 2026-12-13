import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { slugify } from '../src/lib/urls.ts';

const folders = {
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
const [kind, ...words] = process.argv.slice(2);
if (!Object.hasOwn(folders, kind))
  throw Error('Choose a content type: ' + Object.keys(folders).join(', '));
let title = words.join(' ').trim();
if (!title && process.stdin.isTTY) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    title = (await prompt.question('Title: ')).trim();
  } finally {
    prompt.close();
  }
}
const slug = slugify(title);
if (!slug) throw Error('Provide a title containing letters or numbers.');
const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Nairobi' }).format(new Date());
const folder = 'src/content/' + folders[kind];
const template = await readFile(new URL('../templates/' + kind + '.md', import.meta.url), 'utf8');
const vars = { key: kind + '-' + slug, slug, date, title: JSON.stringify(title) };
const text = template.replace(/{{(\w+)}}/g, (_, key) => vars[key]);
const file = folder + '/' + slug + '.md';
await mkdir(folder, { recursive: true });
await writeFile(file, text, { flag: 'wx' });
console.log('Created draft ' + file + '\nReview the metadata and body, then run npm run drafts.');
