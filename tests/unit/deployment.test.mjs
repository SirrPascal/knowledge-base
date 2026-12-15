import { expect, it } from 'vitest';
import { authorize, checkProtection, treeDigest } from '../../scripts/release.mjs';
import legacyRedirect from '../../deploy/legacy-redirect/redirect.mjs';

it('permanently redirects the old site while preserving paths and query parameters', () => {
  for (const path of [
    '/',
    '/journey/',
    '/knowledge/python-formatted-strings/?q=network%20tools&tag=a&tag=b',
    '/labs/a%2Fb/?return=https%3A%2F%2Fexample.invalid%2F&empty=',
    '//example.invalid/path?x=1',
  ]) {
    const request = new Request('https://knowledge-base.gathungupascal19.workers.dev' + path);
    const response = legacyRedirect.fetch(request);
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe('https://sirrpascal.pages.dev' + path);
    expect(response.body).toBeNull();
  }
});

it('targets only knowledge-base when deploying the legacy redirect', async () => {
  const { readFileSync } = await import('node:fs');
  const { parseConfigFileTextToJson } = await import('typescript');
  const path = 'deploy/legacy-redirect/wrangler.jsonc';
  const { config, error } = parseConfigFileTextToJson(path, readFileSync(path, 'utf8'));
  expect(error).toBeUndefined();
  expect(config.name).toBe('knowledge-base');
  expect(config.main).toBe('./redirect.mjs');
  expect(config.routes).toBeUndefined();
  expect(config.assets).toBeUndefined();
});

it('rejects Workers deployment of the Pages site without changing Astro sources', async () => {
  const { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } =
    await import('node:fs');
  const { spawnSync } = await import('node:child_process');
  const { tmpdir } = await import('node:os');
  const { join, resolve } = await import('node:path');
  const { parseConfigFileTextToJson } = await import('typescript');
  const config = readFileSync('wrangler.jsonc', 'utf8');
  const { config: settings, error } = parseConfigFileTextToJson('wrangler.jsonc', config);
  expect(error).toBeUndefined();
  expect(settings.name).toBe('sirrpascal');
  expect(settings.pages_build_output_dir).toBe('./dist');
  expect(settings.assets).toBeUndefined();
  expect(settings.main).toBeUndefined();
  expect(settings.build).toBeUndefined();
  const root = mkdtempSync(join(tmpdir(), 'hub-workers-'));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
  );
  try {
    const files = {
      'wrangler.jsonc': config,
      'package.json': JSON.stringify({
        name: 'static-astro-fixture',
        type: 'module',
        dependencies: { astro: '7.5.1' },
        scripts: { build: 'node -e "throw new Error(\'Unexpected second build\')"' },
      }),
      'astro.config.mjs': 'export default { output: "static" };\n',
    };
    for (const [file, contents] of Object.entries(files)) writeFileSync(join(root, file), contents);
    mkdirSync(join(root, 'public'));
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist/index.html'), '<!doctype html><title>Static fixture</title>');
    const result = spawnSync(
      process.execPath,
      [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--dry-run'],
      {
        cwd: root,
        env: {
          ...env,
          CI: 'true',
          WRANGLER_CI_OVERRIDE_NAME: 'sirrpascal',
          WRANGLER_SEND_METRICS: 'false',
          WRANGLER_LOG_PATH: join(root, 'wrangler.log'),
        },
        encoding: 'utf8',
        stdio: 'pipe',
        timeout: 20000,
      },
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toMatch(/Missing entry-point/);
    expect(result.stdout + result.stderr).not.toMatch(/\[custom build\]|automatically configuri/i);
    for (const [file, contents] of Object.entries(files))
      expect(readFileSync(join(root, file), 'utf8')).toBe(contents);
    expect(readdirSync(join(root, 'public'))).toEqual([]);
    expect(readdirSync(join(root, 'dist'))).toEqual(['index.html']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);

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
