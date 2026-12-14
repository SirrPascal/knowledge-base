import { it, expect } from 'vitest';
import { approved, inspectOutput } from '../../scripts/boundaries.mjs';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
it('rejects native artifacts, backups and private or unapproved source', () => {
  for (const file of [
    'public/backup.zip',
    'public/export.md.private.txt',
    'notes.PRIVATE.TXT',
    'private/doc.md',
    'config/.env.studio',
    'labs/lab.pka',
    'public/lab.pkt',
  ])
    expect(approved(file, '')).toBe(false);
  for (const meta of [
    'draft: true',
    'draft: false\nvisibility: instructor',
    'draft: false\napproved: false',
  ])
    expect(approved('src/content/blog/sample.md', '---\n' + meta + '\n---\n')).toBe(false);
});
it('detects private markers in rendered data', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hub-output-'));
  try {
    const notes = join(dir, 'export.md.private.txt');
    writeFileSync(notes, 'Private review');
    expect(() => inspectOutput(dir)).toThrow(/Restricted/);
    rmSync(notes);
    writeFileSync(join(dir, 'data.json'), 'STUDIO_PRIVATE_SENTINEL');
    expect(() => inspectOutput(dir)).toThrow(/marker/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('blocks unapproved preview files even when no page links to them', async () => {
  const { mkdirSync } = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'hub-social-'));
  try {
    mkdirSync(join(dir, 'social'));
    writeFileSync(join(dir, 'social', 'draft.png'), 'synthetic');
    expect(() => inspectOutput(dir, new Set(['social/reviewed.png']))).toThrow(/Restricted/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps rejecting hidden public files, including Wrangler exclusions', async () => {
  const { mkdirSync } = await import('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { resolve } = await import('node:path');
  const cwd = mkdtempSync(join(tmpdir(), 'hub-hidden-public-'));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
  );
  const run = (exe, ...args) => execFileSync(exe, args, { cwd, env, stdio: 'pipe' });
  const scan = () => run(process.execPath, resolve('scripts/scan.mjs'));
  try {
    run('git', 'init', '-q');
    mkdirSync(join(cwd, 'public'));
    expect(scan).not.toThrow();
    for (const file of ['.assetsignore', '.hidden']) {
      const path = join(cwd, 'public', file);
      writeFileSync(path, '_worker.js\n_routes.json');
      expect(scan).toThrow('Review potential secrets or private files in public/' + file);
      run('git', 'add', '--', 'public/' + file);
      expect(scan).toThrow('Review potential secrets or private files in public/' + file);
      run('git', 'rm', '--cached', '--', 'public/' + file);
      rmSync(path);
    }
    expect(scan).not.toThrow();
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

it('scans staged bytes despite ignored paths and clean working replacements', async () => {
  const { mkdirSync } = await import('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { dirname, resolve } = await import('node:path');
  const cwd = mkdtempSync(join(tmpdir(), 'hub-staging-'));
  // A commit hook can inherit an alternate index. Never point the fixture at it.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')),
  );
  const run = (exe, ...args) => execFileSync(exe, args, { cwd, env, stdio: 'pipe' });
  const scan = () => run(process.execPath, resolve('scripts/scan.mjs'));
  try {
    run('git', 'init', '-q');
    mkdirSync(join(cwd, 'public'));
    writeFileSync(join(cwd, '.gitignore'), '*\n');
    const cases = [
      ['notes.md', '---\ndraft: true\n---\n'],
      ['other/study.md', '---\nvisibility: private\n---\n'],
      ['src/content/blog/idea.md', '---\ndraft: false\napproved: false\n---\n'],
      ['private/studio/working.json', '{}'],
      ['notes.md.private.txt', 'review'],
      ['public/snapshot.png', Buffer.from([137, 80, 78, 71, 0])],
      ['public/social/old.png', 'preview'],
      ['public/mark.svg', 'changed'],
      ['generated/topology.gns3project', 'fixture'],
      ['evidence/attempt.cfg', 'fixture'],
      ['notes.txt', 'STUDIO_PRIVATE_SENTINEL'],
      ['public/site.txt', 'api_key' + '=' + 'fake'.repeat(6)],
    ];
    for (const [file, bytes] of cases) {
      const path = join(cwd, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, bytes);
      run('git', 'add', '-f', '--', file);
      rmSync(path);
      expect(scan, file).toThrow(/staged content|restricted index/);
      run('git', 'rm', '-f', '--cached', '--', file);
    }
    writeFileSync(join(cwd, 'README.md'), 'Reviewed fixture');
    run('git', 'add', '-f', '--', 'README.md');
    expect(scan).not.toThrow();
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 15000);
