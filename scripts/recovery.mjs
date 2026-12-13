import {
  mkdtempSync,
  rmSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  cpSync,
  readdirSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { workspace } from '../studio/workspace.mjs';
import sharp from 'sharp';
const start = performance.now();
const root = mkdtempSync(join(tmpdir(), 'engineering-restore-'));
const git = (...args) => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'pipe'] });
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
try {
  const tracked = [
    'src/content/knowledge/cisco-ios-cli.md',
    'src/content/lessons/read-ios.md',
    'src/lib/catalog.ts',
  ];
  for (const file of tracked) {
    const target = join(root, file.split('/').at(-1));
    writeFileSync(target, git('show', 'HEAD:' + file));
    assert.equal(sha(target), sha(file));
  }
  const fixture = join(root, 'fixture'),
    snapshot = join(root, 'snapshot'),
    restored = join(root, 'restored');
  mkdirSync(fixture);
  const api = workspace(fixture);
  const draft = await api({ action: 'new', kind: 'post', title: 'STUDIO_PRIVATE_SENTINEL' });
  await api({ action: 'journal', entry: { date: '2026-01-01', notes: 'Synthetic fixture' } });
  const lab = await api({ action: 'labStart', lab: 'loss' });
  const data = (
    await sharp({ create: { width: 4, height: 4, channels: 3, background: 'blue' } })
      .png()
      .toBuffer()
  ).toString('base64');
  await api({ action: 'upload', data, name: 'example', alt: 'Blue square' });
  cpSync(fixture, snapshot, { recursive: true });
  cpSync(snapshot, restored, { recursive: true });
  const files = readdirSync(restored, { recursive: true, withFileTypes: true }).filter((d) =>
    d.isFile(),
  );
  for (const f of files) {
    const relative = join(f.parentPath, f.name).slice(restored.length + 1);
    assert.equal(sha(join(fixture, relative)), sha(join(restored, relative)));
  }
  const recovered = workspace(restored);
  assert.equal((await recovered({ action: 'open', id: draft.id })).text, draft.text);
  assert.equal((await recovered({ action: 'labList' })).attempts[0].id, lab.id);
  assert.equal((await recovered({ action: 'list' })).journal.length, 1);
  console.log(
    'Recovered ' +
      tracked.length +
      ' tracked files and ' +
      files.length +
      ' synthetic files in ' +
      Math.round(performance.now() - start) +
      ' ms. Hashes and workspace reads passed.',
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
