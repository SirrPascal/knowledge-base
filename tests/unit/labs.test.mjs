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
it('accepts only the original student digest and imports exactly the bytes it checked', async () => {
  const { vi } = await import('vitest');
  const { writeFileSync, mkdirSync, readFileSync, symlinkSync, rmSync } = await import('node:fs');
  const { hash } = await import('../../studio/workspace.mjs');
  const root = mkdtempSync(join(tmpdir(), 'pinned-student-'));
  try {
    const gen = join(root, 'generator'),
      verified = join(root, 'private/studio/verified');
    mkdirSync(join(gen, 'output'), { recursive: true });
    mkdirSync(verified, { recursive: true });
    const primary = join(gen, 'output/LAB-02A-Basic-Connectivity.pkt'),
      fallback = join(verified, 'LAB-02A.pkt');
    const record = {
      student_file: 'output/LAB-02A-Basic-Connectivity.pkt',
      student_sha256: hash('approved fixture'),
    };
    const setManifest = (r) =>
      writeFileSync(join(gen, 'labs.json'), JSON.stringify({ 'LAB-02A': r }));
    setManifest(record);
    writeFileSync(primary, 'resaved fixture');
    vi.stubEnv('HUB_GENERATOR', gen);
    vi.resetModules();
    const api = (await import('../../studio/workspace.mjs')).workspace(root);
    const attempt = await api({ action: 'labStart', lab: 'branch' });
    const request = { action: 'labStudent', id: attempt.id, revision: 0, approve: true };
    await expect(api(request)).rejects.toThrow(/checksum/);
    writeFileSync(fallback, 'approved fixture');
    expect((await api({ action: 'labList' })).generator.match).toBe(true);
    const saved = await api(request);
    expect(saved.artifacts[0].hash).toBe(record.student_sha256);
    expect(readFileSync(primary, 'utf8')).toBe('resaved fixture');
    writeFileSync(fallback, 'changed');
    await expect(api({ ...request, revision: 1 })).rejects.toThrow(/checksum/);
    writeFileSync(primary, 'approved fixture');
    expect((await api({ action: 'labList' })).generator.match).toBe(true);
    setManifest({ ...record, student_file: '../elsewhere.pkt' });
    expect((await api({ action: 'labList' })).generator.match).toBeFalsy();
    setManifest(record);
    rmSync(primary);
    symlinkSync(fallback, primary);
    writeFileSync(fallback, 'approved fixture');
    expect((await api({ action: 'labList' })).generator.match).toBeFalsy();
  } finally {
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  }
});
