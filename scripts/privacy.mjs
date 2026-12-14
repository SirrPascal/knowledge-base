import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
  readFileSync,
  symlinkSync,
  rmSync,
  existsSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { workspace, checklist } from '../studio/workspace.mjs';
const dir = mkdtempSync(join(tmpdir(), 'hub-privacy-'));
const site = 'https://example.invalid/knowledge-base/';
const run = (cmd, args) =>
  execFileSync(cmd, args, {
    cwd: dir,
    env: { ...process.env, SITE_URL: site, SHOW_DRAFTS: 'false' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
const examples = [
  ['visiblefixture', false, 'public'],
  ['concealedfixture', true, 'public'],
  ['restrictedfixture', false, 'private'],
  ['instructorfixture', false, 'instructor'],
];
try {
  for (const path of execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)) {
    if (!/^(src\/|scripts\/|public\/|astro.config.mjs|tsconfig.json|package.json)/.test(path))
      continue;
    const dest = join(dir, path);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(path, dest);
  }
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'dir');
  const api = workspace(dir);
  const marker = 'STUDIO_PRIVATE_SENTINEL';
  const session = await api({
    action: 'journal',
    entry: {
      date: '2026-01-01',
      course: 'python-course',
      module: 'python-1',
      lesson: 'typed-interfaces',
      notes: marker,
    },
  });
  assert.equal((await api({ action: 'list' })).journal[0].id, session.id);
  const revise = (d, action, props = {}) => api({ action, id: d.id, version: d.version, ...props });
  async function prepare(kind, title, related, body) {
    const draft = await api({ action: 'new', kind, title, domain: 'automation', topic: 'python' });
    const saved = await revise(draft, 'save', {
      body,
      changes: { description: 'Synthetic ' + title + ' verification', related },
      notes: marker,
    });
    const review = await revise(saved, 'review');
    assert.equal(review.state, 'In review');
    assert(!existsSync(join(dir, 'src/content', draft.id)));
    const prepared = await revise(review, 'prepare', { approve: true, checks: checklist });
    assert.equal(prepared.data.draft, false);
    assert(!prepared.text.includes(marker));
    return prepared.data.key;
  }
  const note = await prepare(
    'note',
    'counterfixture',
    ['typed-interfaces', 'python-toolkit'],
    '\n## Compare counters\n\n```python\nprint(350 - 100)\n```\n',
  );
  const { id } = await api({ action: 'labStart', lab: 'interface-analyser' });
  await api({ action: 'labRecord', id, revision: 0, fields: { output: '250', notes: marker } });
  const evidence = await api({
    action: 'labImport',
    id,
    revision: 1,
    extension: 'txt',
    data: Buffer.from(marker).toString('base64'),
  });
  assert.equal(evidence.artifacts.length, 1);
  const lab = await prepare(
    'lab',
    'labfixture',
    [note],
    '\n## Observation\n\nThe synthetic counter increased by 250 bytes.\n',
  );
  const skill = await api({ action: 'open', id: 'competencies/interface-data.md' });
  const edited = await revise(skill, 'save', {
    changes: { state: 'Practised', related: [lab] },
    notes: marker,
  });
  assert.equal(edited.data.state, 'Practised');
  assert(!readFileSync(join(dir, 'src/content', skill.id), 'utf8').includes(lab));
  const post = await prepare(
    'post',
    'visiblefixture',
    [note, lab, 'python-toolkit'],
    '\n## Fixture\n\nCompare two synthetic counter samples.\n',
  );
  for (const [label, draft, visibility] of examples.slice(1))
    writeFileSync(
      join(dir, 'src/content/blog/' + label + '.md'),
      [
        '---',
        'key: ' + label,
        'slug: ' + label,
        'title: ' + label,
        'description: Synthetic publication verification',
        'published: "2026-01-01"',
        'updated: "2026-01-01"',
        'draft: ' + draft,
        'approved: false',
        'tags: [hiddenmetadatafixture]',
        'related: [' + note + ']',
        'visibility: ' + visibility,
        'category: Tutorials',
        '---',
        '',
        '## Fixture',
        label + ' marker.',
      ].join('\n'),
      { flag: 'wx' },
    );
  const blocked = await api({ action: 'new', kind: 'post', title: 'blockedfixture' });
  const forbidden = await revise(blocked, 'save', {
    changes: { description: 'Synthetic summary', related: ['restrictedfixture'] },
  });
  const pending = await revise(forbidden, 'review');
  await assert.rejects(
    revise(pending, 'prepare', { approve: true, checks: checklist }),
    /unpublished reference/,
  );
  run(resolve('node_modules/.bin/astro'), ['build']);
  run(resolve('node_modules/.bin/pagefind'), ['--site', 'dist']);
  console.log(run(process.execPath, ['scripts/verify.mjs']).toString().trim());
  const dist = join(dir, 'dist');
  for (const [label, draft, visibility] of examples) {
    const visible = !draft && visibility === 'public';
    assert.equal(existsSync(join(dist, 'blog', label, 'index.html')), visible);
    for (const file of ['rss.xml', 'sitemap-0.xml', 'blog/index.html', 'blog/archive/index.html']) {
      assert.equal(
        readFileSync(join(dist, file), 'utf8').includes(label),
        visible,
        file + ' · ' + label,
      );
    }
  }
  const browser = await chromium.launch({
    channel:
      !process.env.CI && existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
  });
  try {
    const page = await browser.newPage();
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (!url.startsWith(site)) return route.abort();
      const target = join(dist, decodeURIComponent(url.slice(site.length).split('?')[0]));
      if (!target.startsWith(dist + '/') && target !== dist) return route.abort();
      const file = target.endsWith('/')
        ? target + 'index.html'
        : target === dist
          ? join(dist, 'index.html')
          : target;
      if (!existsSync(file)) return route.fulfill({ status: 404, body: 'Missing' });
      return route.fulfill({ path: file });
    });
    assert(existsSync(join(dist, 'social', post + '.png')));
    await page.goto(site + 'blog/visiblefixture/');
    for (const target of [
      'knowledge/counterfixture/',
      'labs/labfixture/',
      'projects/python-toolkit/',
    ]) {
      assert(
        await page.locator('a[href="' + new URL(site).pathname + target + '"]').count(),
        target,
      );
    }
    await page.goto(site + 'knowledge/counterfixture/');
    assert((await page.locator('pre').first().innerText()).includes('350 - 100'));
    assert(await page.locator('a[href$="/blog/visiblefixture/"]').count());
    await page.goto(site + 'blog/');
    const indexed = await page.evaluate(async (site) => {
      const index = await import(site + 'pagefind/pagefind.js');
      const hits = await index.search(null);
      return Promise.all(
        hits.results.map(async (hit) => {
          const { url, content, meta, filters } = await hit.data();
          return { url, content, meta, filters };
        }),
      );
    }, site);
    assert(indexed.length > 0);
    const contents = JSON.stringify(indexed);
    for (const label of ['counterfixture', 'labfixture'])
      assert(indexed.some((d) => d.url.endsWith('/' + label + '/')));
    for (const hidden of [marker, 'hiddenmetadatafixture', 'blockedfixture'])
      assert(!contents.includes(hidden), 'Private metadata indexed');
    console.log(
      'Exercised a disposable journal, Python note, private lab evidence, competency edit, project links, publication approval and backlinks.',
    );
    for (const [label, draft, visibility] of examples) {
      const visible = !draft && visibility === 'public';
      assert.equal(
        indexed.some((d) => d.url.includes('/blog/' + label + '/')),
        visible,
        label + ' search route',
      );
      assert.equal(contents.includes(label), visible, label + ' indexed content');
    }
    console.log('Inspected ' + indexed.length + ' indexed documents, metadata and routes.');
    console.log(
      'Checked a published post and three excluded posts in routes, archive, RSS, sitemap and Pagefind.',
    );
  } finally {
    await browser.close();
  }
} catch (error) {
  console.error(error.stderr?.toString().slice(-1600) ?? '');
  throw error;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
