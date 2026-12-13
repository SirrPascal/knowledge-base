import { it, expect } from 'vitest';
import { catalog, manifest, grade, discover } from '../../studio/labs.mjs';
import { workspace } from '../../studio/workspace.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
it('validates lab privacy and objective-specific numeric checks', () => {
  expect(() => manifest.parse({ ...catalog[0], privacy: 'public' })).toThrow();
  expect(grade('loss', '2.0')).toContain('matches');
  expect(grade('utilization', '80')).toContain('differs');
  expect(() => grade('loss', 'NaN')).toThrow();
});
it('isolates attempts and records assisted work without exposing raw answers', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hub-labs-'));
  try {
    const api = workspace(root);
    const a = await api({ action: 'labStart', lab: 'loss' });
    const b = await api({ action: 'labStart', lab: 'loss' });
    expect(a.id).not.toBe(b.id);
    const first = await api({
      id: a.id,
      revision: 0,
      action: 'labRecord',
      fields: { output: '1' },
      assisted: true,
    });
    expect(first.assisted).toBe(true);
    await expect(api({ action: 'labRecord', id: a.id, revision: 0, fields: {} })).rejects.toThrow(
      /changed/,
    );
    const upload = (revision, value) =>
      api({
        action: 'labImport',
        id: a.id,
        revision,
        extension: 'cfg',
        data: Buffer.from(value).toString('base64'),
      });
    await upload(1, 'one');
    const saved = await upload(2, 'two');
    expect(
      (
        await api({
          id: a.id,
          revision: 3,
          action: 'labDiff',
          left: saved.artifacts[0].file,
          right: saved.artifacts[1].file,
        })
      ).diff,
    ).toContain('two');
    expect((await api({ action: 'labList' })).attempts.find((x) => x.id === b.id).entries).toEqual(
      [],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
it('uses only an approved HTTPS version endpoint and handles offline servers', async () => {
  await expect(discover('http://example.invalid')).rejects.toThrow();
  await expect(
    discover('https://example.invalid', async () => new Response('', { status: 503 })),
  ).rejects.toThrow();
  const result = await discover('https://example.invalid', async (url) => {
    expect(url).toMatch(/v2\/version$/);
    return Response.json({ version: '2.2' });
  });
  expect(result.version).toBe('2.2');
});
