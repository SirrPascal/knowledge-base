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
  for (const [label, draft, visibility] of examples)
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
        'approved: ' + (label === 'visiblefixture'),
        'visibility: ' + visibility,
        'category: Tutorials',
        '---',
        '',
        '## Fixture',
        label + ' marker.',
      ].join('\n'),
      { flag: 'wx' },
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
    await page.goto(site + 'blog/');
    const indexed = await page.evaluate(async (site) => {
      const index = await import(site + 'pagefind/pagefind.js');
      const hits = await index.search(null);
      return Promise.all(
        hits.results.map(async (hit) => {
          const { url, content, meta } = await hit.data();
          return { url, content, meta };
        }),
      );
    }, site);
    assert(indexed.length > 0);
    const contents = JSON.stringify(indexed);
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
      'Checked one published and three excluded fixtures in routes, archive, RSS, sitemap and Pagefind.',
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
