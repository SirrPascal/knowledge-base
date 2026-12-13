import { mkdir, writeFile, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { folders, createDraft } from './templates.mjs';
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

const { id, text } = createDraft(kind, title);
const file = 'src/content/' + id;
await mkdir('src/content/' + folders[kind], { recursive: true });
if (existsSync('.git/info') && !existsSync(file))
  await appendFile('.git/info/exclude', '\n/' + file + '\n');
await writeFile(file, text, { flag: 'wx' });
console.log('Created draft ' + file + '\nReview the metadata and body, then run npm run drafts.');
