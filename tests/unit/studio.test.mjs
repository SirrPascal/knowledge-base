import { it, expect, afterEach } from 'vitest';
import {
  mkdtempSync,
  rmSync,
  symlinkSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { workspace, edit, split, checklist } from '../../studio/workspace.mjs';
import sharp from 'sharp';
const roots = [];
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'studio-'));
  roots.push(root);
  return { root, api: workspace(root) };
}
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});
it('preserves YAML, comments, nested fields, MDX, Unicode and whitespace', () => {
  const text =
    '---\r\ntitle: ñ # comment\r\nextra:\r\n  flag: true\r\n  content: |\r\n    interface Gi0\r\n---\r\n<Component />\r\n~~~py\r\n  print("λ")\r\n~~~\r\n|a|b|\r\n$π$ ![](./lab.png)\r\n';
  expect(edit(text, {}, split(text).body.replaceAll('\r', ''))).toBe(text);
  const next = edit(text, { title: 'Another title' });
  expect(split(next).data.extra).toEqual(split(text).data.extra);
  expect(split(next).body).toBe(split(text).body);
  expect(next).toContain('# comment');
});
it('saves revisions privately, detects stale tabs, validates review, prepares only with explicit approval', async () => {
  const { root, api } = fixture();
  const d = await api({ action: 'new', kind: 'note', title: 'Example' });
  const file = join(root, 'src/content', d.id);
  const call = (r, action, extra = {}) => api({ id: d.id, version: r.version, action, ...extra });
  await expect(call(d, 'save', { changes: { domain: 'unknown' } })).rejects.toThrow();
  const n = await call(d, 'save', { changes: { description: 'Example note' }, body: 'Test' });
  expect(existsSync(file)).toBe(false);
  expect((await call(n, 'revision', { revision: n.history[0] })).text).toBe(d.text);
  await expect(call(d, 'save')).rejects.toThrow(/Conflict/);
  const r = await call(n, 'review');
  await expect(call(r, 'prepare', { checks: checklist })).rejects.toThrow();
  const p = await call(r, 'prepare', { approve: true, checks: checklist });
  expect(split(readFileSync(file, 'utf8')).data.draft).toBe(false);
  writeFileSync(file, p.text + 'external');
  await expect(call(p, 'save')).rejects.toThrow(/Conflict/);
  expect(readFileSync(file, 'utf8')).toContain('external');
});
it('denies unknown operations, traversal, symlinks and disguised images', async () => {
  const { root, api } = fixture();
  await expect(api({ action: 'open', id: 'labs/../secret.md' })).rejects.toThrow();
  await expect(
    api({ action: 'upload', name: 'hello', alt: 'Hello', data: 'YWJj' }),
  ).rejects.toThrow();
  mkdirSync(join(root, 'outside'));
  symlinkSync(join(root, 'outside'), join(root, 'private'));
  await expect(api({ action: 'new', kind: 'lab', title: 'Example' })).rejects.toThrow(/link/);
});
it('deduplicates raster imports and records private notes', async () => {
  const { api } = fixture();
  const data = (
    await sharp({ create: { width: 2, height: 2, channels: 3, background: 'red' } })
      .png()
      .toBuffer()
  ).toString('base64');
  for (let i = 0; i < 2; i++) await api({ action: 'upload', name: 'lab', alt: 'Red', data });
  await api({ action: 'journal', entry: { date: '2026-01-01', notes: 'test' } });
  const records = await api({ action: 'list' });
  expect(records.media).toHaveLength(1);
  expect(records.journal).toHaveLength(1);
});
it('commits only approved Markdown and preserves unrelated staged changes', async () => {
  const { root, api } = fixture();
  const { execFileSync } = await import('node:child_process');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '--quiet', '-b', 'main');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'test@example.invalid');
  writeFileSync(join(root, 'other.txt'), 'initial');
  git('add', 'other.txt');
  git('commit', '-qm', 'Fixture');
  writeFileSync(join(root, 'other.txt'), 'unrelated');
  git('add', 'other.txt');
  let d = await api({
    action: 'new',
    kind: 'post',
    title: 'Example post',
    format: 'Research article',
  });
  const request = (action, opts = {}) => api({ action, id: d.id, version: d.version, ...opts });
  d = await request('save', {
    body: 'A reviewed fixture.',
    changes: { description: 'Example description' },
  });
  d = await request('review');
  d = await request('prepare', { checks: checklist, approve: true });
  await expect(request('stage')).rejects.toThrow();
  await request('stage', { approve: true });
  await request('commit', { approve: true });
  expect(git('diff', '--cached', '--name-only').trim()).toBe('other.txt');
  expect(git('show', 'HEAD:src/content/' + d.id)).toContain('approved: true');
});
