import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
  unlinkSync,
} from 'node:fs';
import formats from '../src/config/formats.json' with { type: 'json' };
import { z } from 'astro/zod';
import { labs } from './labs.mjs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { parseDocument } from 'yaml';
import sharp from 'sharp';
import { createDraft, folders } from '../scripts/templates.mjs';
import { schemas, sections } from '../src/lib/schemas.ts';
import { validate } from '../src/lib/validation.ts';
import taxonomy from '../src/config/taxonomy.json' with { type: 'json' };
import { slugify } from '../src/lib/urls.ts';

export const hash = (s) => createHash('sha256').update(s).digest('hex');
function check(valid, message) {
  if (!valid) throw Error(message);
}
const allowed = /^[a-z]+\/[a-z0-9]+(?:-[a-z0-9]+)*\.mdx?$/;
export const checklist = [
  'Accuracy and terminology',
  'Complete, reproducible steps',
  'Sources, rights and working links',
  'Evidence and code reviewed',
  'Accessible content and safe assets',
  'No secrets or confidential data',
  'Social metadata and release status',
];
export function split(source) {
  const m = /^---(\r?\n)([\s\S]*?)^---(?:\r?\n|$)/m.exec(source);
  check(m && m.index === 0, 'Expected YAML frontmatter');
  const doc = parseDocument(m[2], { schema: 'core' });
  check(!doc.errors.length, doc.errors[0]?.message);
  const data = doc.toJS({ maxAliasCount: 0 });
  check(data && typeof data === 'object' && !Array.isArray(data), 'Metadata must be a mapping');
  return { doc, data, head: m[0], newline: m[1], body: source.slice(m[0].length) };
}
export function edit(source, changes = {}, body) {
  const { doc, head, newline, body: before } = split(source);
  for (const [key, v] of Object.entries(changes)) {
    check(/^[a-zA-Z][a-zA-Z0-9]*$/.test(key), 'Unsupported field');
    if (v === null) doc.delete(key);
    else doc.set(key, v);
  }
  const prefix = Object.keys(changes).length
    ? ('---\n' + doc.toString({ lineWidth: 0 }) + '---\n').replace(/\n/g, newline)
    : head;
  return (
    prefix +
    (body === undefined || before.replace(/\r\n/g, '\n') === body
      ? before
      : body.replace(/\r?\n/g, newline))
  );
}
function fieldOptions(schema) {
  const fields = {};
  for (const [k, f] of Object.entries(schema.shape)) {
    let t = f;
    while (t.unwrap && ['optional', 'default', 'nonoptional'].includes(t.type)) t = t.unwrap();
    fields[k] = t.options && t.type === 'enum' ? t.options : t.type;
  }
  return fields;
}
export function workspace(root) {
  const local = 'private/studio/';
  const path = (relative) => {
    let p = root;
    for (const name of relative.split('/')) {
      check(/^[\w.-]+$/.test(name) && name !== '.' && name !== '..', 'Unsafe path');
      p = join(p, name);
      const st = lstatSync(p, { throwIfNoEntry: false });
      check(
        !st || (!st.isSymbolicLink() && (st.isDirectory() || (st.isFile() && st.nlink === 1))),
        'Blocked link or special file',
      );
    }
    return p;
  };
  const read = (file, otherwise = '') => {
    const p = path(file);
    if (!existsSync(p)) return otherwise;
    check(lstatSync(p).size <= 4 * 1024 * 1024, 'File too large');
    return readFileSync(p, 'utf8');
  };
  function write(file, bytes) {
    check(Buffer.byteLength(bytes) <= 4 * 1024 * 1024, 'Save too large');
    const dest = path(file),
      tmp = dest + '.' + randomUUID();
    mkdirSync(path(file.slice(0, file.lastIndexOf('/'))), { recursive: true, mode: 0o700 });
    try {
      writeFileSync(tmp, bytes, { flag: 'wx', mode: 0o600, flush: true });
      renameSync(tmp, dest);
    } finally {
      if (existsSync(tmp)) unlinkSync(tmp);
    }
  }
  const list = (folder) => (existsSync(path(folder)) ? readdirSync(path(folder)) : []);
  const json = (file) => JSON.parse(read(local + file, 'null'));
  const put = (file, v) => write(local + file, JSON.stringify(v));
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      timeout: 10000,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  const source = (id) => 'src/content/' + id;
  const draft = (id) => 'working/' + id + '.json';
  const originalIds = () =>
    sections
      .flatMap((k) => list('src/content/' + k).map((f) => k + '/' + f))
      .filter((id) => allowed.test(id));
  const ids = () =>
    Array.from(
      new Set([
        ...originalIds(),
        ...sections
          .flatMap((k) =>
            list(local + 'working/' + k)
              .filter((f) => f.endsWith('.json'))
              .map((f) => k + '/' + f.slice(0, -5)),
          )
          .filter((f) => allowed.test(f)),
      ]),
    );
  function open(id) {
    check(
      typeof id === 'string' && allowed.test(id) && sections.includes(id.split('/')[0]),
      'Invalid document',
    );
    const base = read(source(id)),
      saved = json(draft(id)),
      text = saved?.text ?? base;
    const version = hash(JSON.stringify([base, saved]));
    return {
      id,
      text,
      version,
      state: saved?.state ?? (base && !split(base).data.draft ? 'In source' : 'Draft'),
      notes: saved?.notes ?? '',
      conflict: !!saved && saved.base !== hash(base),
      base: hash(base),
    };
  }
  const describe = (d) => {
    const { body, head, data } = split(d.text);
    const collection = d.id.split('/')[0];
    return {
      ...d,
      body,
      head,
      data,
      fields: fieldOptions(schemas[collection]),
      history: list(local + 'history/' + d.id)
        .filter((n) => /^\d+-[\da-f-]+\.json$/.test(n))
        .sort()
        .reverse(),
    };
  };
  function store(d, text, state = 'Draft', notes = d.notes) {
    if (d.text)
      put('history/' + d.id + '/' + Date.now() + '-' + randomUUID() + '.json', {
        text: d.text,
        state: d.state,
        notes: d.notes,
      });
    put(draft(d.id), { text, state, base: d.base, notes, when: new Date() });
    return describe(open(d.id));
  }
  const record = (id, text) => {
    const collection = id.split('/')[0];
    return { collection, data: schemas[collection].parse(split(text).data) };
  };
  function review(id, text, preparing) {
    const item = record(id, text);
    const others = originalIds()
      .filter((f) => f !== id)
      .map((f) => record(f, read(source(f))));
    validate([...others, item]);
    if (!preparing) return;
    check(!item.data.draft && item.data.visibility === 'public', 'Select public visibility first');
    check(id.endsWith('.md'), 'MDX requires manual source review');
    const { body } = split(text);
    check(body.trim().length > 0, 'Empty document');
    check(
      !/<[a-z!/]|javascript\s*:|data\s*:\s*text\/html/i.test(
        body.replace(/^\x60\x60\x60[^\n]*\n[\s\S]*?^\x60\x60\x60\s*$/gm, ''),
      ),
      'Active markup needs manual review',
    );
    for (const [, href] of body.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
      check(
        /^\.\/[\w-]+\.(svg|png|webp|jpe?g)$/i.test(href) &&
          existsSync(path('src/content/' + item.collection + '/' + href.slice(2))),
        'Review local image ' + href,
      );
    }
  }
  const media = () =>
    list(local + 'media')
      .filter((n) => /^[a-f0-9]{64}\.json$/.test(n))
      .map((n) => json('media/' + n));
  const journals = () =>
    list(local + 'journal')
      .filter((n) => /^[a-f0-9-]+\.json$/.test(n))
      .map((n) => json('journal/' + n));
  const laboratory = labs({ json, put, list, path, write, local });
  return async (q) => {
    if (q.action?.startsWith('lab')) return laboratory(q);
    const { action, id } = q;
    if (action === 'list') {
      const items = ids().map((id) => {
        try {
          const d = open(id);
          return { ...split(d.text).data, id, state: d.state, conflict: d.conflict };
        } catch {
          return { id, title: id, state: 'Needs attention' };
        }
      });
      return {
        items,
        folders,
        taxonomy,
        checklist,
        media: media(),
        journal: journals(),
        editorial: list(local + 'editorial')
          .filter((n) => /^[a-f0-9-]+\.json$/.test(n))
          .map((n) => json('editorial/' + n)),
        status: existsSync(join(root, '.git')) ? git('status', '--short', '--', 'src/content') : '',
      };
    }
    if (action === 'event') {
      const item = z
        .object({
          date: z.iso.date(),
          article: z.string(),
          kind: z.enum([
            'Idea',
            'Research',
            'Review date',
            'Target date',
            'Changes requested',
            'Distribution',
            'Archived',
          ]),
          notes: z.string().trim().min(1),
        })
        .parse(q);
      put('editorial/' + randomUUID() + '.json', item);
      return item;
    }
    if (action === 'journal') {
      check(q.entry?.date && q.entry?.notes?.trim(), 'Enter a date and notes');
      const item = { ...q.entry, id: randomUUID() };
      put('journal/' + item.id + '.json', item);
      return item;
    }
    if (action === 'upload') {
      const bytes = Buffer.from(q.data, 'base64');
      check(
        bytes.length <= 3e6 && q.alt?.trim() && slugify(q.name),
        'Choose a small image, name and alt text',
      );
      check(
        /^(89504e470d0a1a0a|ffd8ff|52494646........57454250)/.test(
          bytes.subarray(0, 12).toString('hex'),
        ),
        'Only PNG, JPEG or WebP',
      );
      const image = sharp(bytes, { limitInputPixels: 16000000 });
      const output = await image.rotate().webp({ lossless: true }).toBuffer();
      const key = hash(output),
        name = slugify(q.name).slice(0, 60) + '-' + key.slice(0, 10) + '.webp';
      if (!json('media/' + key + '.json')) {
        write(local + 'media/' + key + '.webp', output);
        put('media/' + key + '.json', {
          name,
          key,
          alt: q.alt,
          caption: q.caption,
          credit: q.credit,
        });
      }
      return { key };
    }
    if (action === 'image') {
      check(/^[a-f0-9]{64}$/.test(q.key), 'Unknown image');
      return { image: readFileSync(path(local + 'media/' + q.key + '.webp')).toString('base64') };
    }
    if (action === 'new') {
      const created = createDraft(q.kind, q.title.trim());
      const d = open(created.id);
      check(!d.text, 'This filename already exists');
      const changes =
        q.kind === 'note'
          ? { domain: q.domain || 'network-engineering', topic: q.topic || 'fundamentals' }
          : {};
      if (q.kind === 'post' && q.format) {
        check(Object.hasOwn(formats, q.format), 'Unsupported format');
        changes.format = q.format;
        if (q.series) {
          changes.series = q.series;
          changes.part = Number(q.part);
        }
        q.body ??=
          '\n' + [...formats[q.format], 'References'].map((s) => '## ' + s + '\n').join('\n');
      }
      const text = edit(created.text, changes, q.body);
      record(created.id, text);
      return store(d, text, 'Draft', q.attribution ?? '');
    }
    const d = open(id);
    check(d.text, 'Missing document');
    if (action === 'open') return describe(d);
    const file = source(id);
    if (action === 'git')
      return {
        log: git('log', '-20', '--format=%H %ad %an %s', '--date=short', '--', file),
        diff: git('diff', '--no-ext-diff', 'HEAD', '--', file),
      };
    if (action === 'revision') {
      if (/^[0-9a-f]{40}$/.test(q.revision)) return { text: git('show', q.revision + ':' + file) };
      check(describe(d).history.includes(q.revision), 'Unknown revision');
      return json('history/' + id + '/' + q.revision);
    }
    check(
      !d.conflict && d.version === q.version,
      'Conflict. Download your edit and compare with the current file.',
    );
    if (action === 'attach') {
      const asset = media().find((m) => m.key === q.key);
      check(asset && q.approve === true, 'Approve image for public source first');
      const bytes = readFileSync(path(local + 'media/' + asset.key + '.webp'));
      check(hash(bytes) === asset.key, 'Image changed');
      const dest = 'src/content/' + id.split('/')[0] + '/' + asset.name;
      if (!existsSync(path(dest))) write(dest, bytes);
      check(hash(readFileSync(path(dest))) === asset.key, 'Image name in use');
      return { name: asset.name, alt: asset.alt };
    }
    if (action === 'save') {
      const text = q.raw ?? edit(d.text, q.changes, q.body);
      const item = record(id, text),
        before = record(id, d.text);
      check(
        item.data.key === before.data.key && item.data.draft === before.data.draft,
        'Keep the stable key and draft flag',
      );
      check(
        !ids().some(
          (f) =>
            f !== id &&
            f.split('/')[0] === item.collection &&
            split(open(f).text).data.slug === item.data.slug,
        ),
        'Duplicate slug',
      );
      if (text === d.text && q.notes === d.notes) return describe(d);
      return store(d, text, 'Draft', q.notes);
    }
    if (action === 'review') {
      review(id, d.text, false);
      return store(d, d.text, 'In review');
    }
    if (action === 'prepare') {
      check(
        d.state === 'In review' &&
          q.approve === true &&
          checklist.every((k) => q.checks?.includes(k)),
        'Review and approve all items first',
      );
      const text = id.startsWith('blog/')
        ? edit(d.text, { draft: false, approved: true })
        : split(d.text).data.draft
          ? edit(d.text, { draft: false })
          : d.text;
      review(id, text, true);
      check(open(id).version === d.version, 'Source changed');
      if (read(file))
        put('history/' + id + '/' + Date.now() + '-' + randomUUID() + '.json', {
          text: read(file),
          state: 'Prior source',
          notes: '',
        });
      write(file, text);
      return store({ ...d, base: hash(text) }, text, 'Prepared');
    }
    if (['stage', 'commit'].includes(action)) {
      check(
        q.approve === true && d.state === 'Prepared' && d.text === read(file),
        'Approve prepared file first',
      );
      if (action === 'stage') {
        check(
          !git('diff', '--cached', '--name-only', '--', file),
          'File already staged. Review the index manually.',
        );
        git('add', '-f', '--', file);
      } else {
        check(git('show', ':' + file) === d.text, 'Stage the exact reviewed version first');
        git('commit', '--only', '-m', 'Publish ' + id, '--', file);
      }
      return { ok: true };
    }
    throw Error('Unsupported operation');
  };
}
