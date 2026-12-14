import { expect, it } from 'vitest';
import { authorize, checkProtection, treeDigest } from '../../scripts/release.mjs';
it('requires an exact public URL and release revision', () => {
  const sha = 'a'.repeat(40),
    valid = {
      SITE_URL: 'https://owner.github.io/knowledge-base/',
      APPROVED_URL: 'https://owner.github.io/knowledge-base/',
      GITHUB_SHA: sha,
      APPROVED_SHA: sha,
    };
  expect(() => authorize(valid)).not.toThrow();
  expect(() => authorize({ ...valid, APPROVED_SHA: 'b'.repeat(40) })).toThrow();
  expect(() => authorize({ ...valid, APPROVED_URL: 'https://owner.github.io/' })).toThrow();
  for (const url of [
    'https://localhost/',
    'https://127.0.0.1/',
    'https://example.invalid/',
    'https://demo.test/',
    'http://owner.github.io/',
    'https://owner.github.io/?draft=yes',
    'https://owner.github.io/?',
    'https://owner.github.io/./',
    'https://owner.github.io:443/',
  ])
    expect(() => authorize({ ...valid, SITE_URL: url, APPROVED_URL: url })).toThrow();
});

it('refuses missing environment rules, an unprotected or stale head, and non-owner dispatches', async () => {
  const env = {
    GITHUB_REPOSITORY: 'owner/site',
    GITHUB_ACTOR: 'owner',
    GITHUB_TRIGGERING_ACTOR: 'owner',
    GITHUB_SHA: 'a'.repeat(40),
  };
  const main = { protected: true, commit: { sha: env.GITHUB_SHA } };
  const envPolicy = {
    name: 'github-pages',
    deployment_branch_policy: { protected_branches: true },
    protection_rules: [{ type: 'required_reviewers', reviewers: [{}] }],
  };
  const api =
    (branch = main, pages = envPolicy) =>
    async (url) =>
      Response.json(url.endsWith('branches/main') ? branch : pages);
  await expect(checkProtection(env, api())).resolves.toBeUndefined();
  for (const request of [
    api({ ...main, protected: false }),
    api({ ...main, commit: { sha: 'other' } }),
    api(main, {}),
    api(main, { ...envPolicy, protection_rules: [] }),
    async () => new Response('', { status: 404 }),
  ]) {
    await expect(checkProtection(env, request)).rejects.toThrow();
  }
  await expect(
    checkProtection({ ...env, GITHUB_TRIGGERING_ACTOR: 'other' }, api()),
  ).rejects.toThrow(/owner/);
});
it('binds a static release digest to paths and bytes and refuses links', async () => {
  const { mkdtempSync, writeFileSync, renameSync, symlinkSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const root = mkdtempSync(join(tmpdir(), 'hub-tree-'));
  try {
    const home = join(root, 'index.html'),
      file = join(root, 'a');
    writeFileSync(home, 'site');
    writeFileSync(file, 'original');
    const first = treeDigest(root);
    writeFileSync(file, 'changed');
    expect(treeDigest(root)).not.toBe(first);
    writeFileSync(file, 'original');
    expect(treeDigest(root)).toBe(first);
    renameSync(file, join(root, 'b'));
    expect(treeDigest(root)).not.toBe(first);
    symlinkSync(home, file);
    expect(() => treeDigest(root)).toThrow(/regular/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
