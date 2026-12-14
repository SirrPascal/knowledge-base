import assert from 'node:assert/strict';
import { isIP } from 'node:net';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
export function authorize({ SITE_URL, APPROVED_URL, GITHUB_SHA, APPROVED_SHA }) {
  const url = new URL(SITE_URL);
  assert.equal(url.href, SITE_URL, 'Use the exact normalized site URL');
  assert.equal(url.href, APPROVED_URL, 'Enter the exact canonical URL approved for release');
  assert(
    url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash &&
      !/[?#]/.test(SITE_URL),
    'HTTPS origin with no credentials, query or fragment required',
  );
  assert(/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(url.pathname), 'Use a normalized path ending in /');
  const host = url.hostname;
  assert(
    host.includes('.') &&
      !isIP(host) &&
      !host.endsWith('.') &&
      !/(?:^|\.)(?:localhost|invalid|test|local|internal|example|example\.(?:com|org|net))$/i.test(
        host,
      ),
    'Use a real public hostname',
  );
  assert(
    /^[a-f0-9]{40}$/.test(GITHUB_SHA) && GITHUB_SHA === APPROVED_SHA,
    'Enter the approved full commit SHA',
  );
}

export function treeDigest(root = 'dist') {
  const files = readdirSync(root, { recursive: true, withFileTypes: true });
  assert(
    files.every((f) => f.isDirectory() || f.isFile()),
    'Only regular files and directories may ship',
  );
  const paths = files
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(root.length + 1))
    .sort();
  assert(paths.includes('index.html'), 'Missing site root');
  const hash = createHash('sha256');
  for (const name of paths) {
    const h = createHash('sha256')
      .update(readFileSync(join(root, name)))
      .digest('hex');
    hash.update(name + '\0' + h + '\n');
  }
  return hash.digest('hex');
}

export async function checkProtection(env, request = fetch) {
  const {
    GITHUB_REPOSITORY: repo,
    GITHUB_SHA: sha,
    GITHUB_ACTOR: actor,
    GITHUB_TRIGGERING_ACTOR: trigger,
  } = env;
  assert(/^[\w-]+\/[\w.-]+$/.test(repo), 'Expected a GitHub repository');
  const owner = repo.split('/')[0].toLowerCase();
  assert(
    actor?.toLowerCase() === owner && trigger?.toLowerCase() === owner,
    'Only the repository owner may request deployment',
  );
  const read = async (path) => {
    const res = await request('https://api.github.com/repos/' + repo + '/' + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    assert(res.ok, 'Could not confirm GitHub protection for ' + path);
    return res.json();
  };
  const branch = await read('branches/main');
  assert(
    branch.protected === true && branch.commit.sha === sha,
    'Require protected main at the reviewed revision',
  );
  const pages = await read('environments/github-pages');
  assert(
    pages.name === 'github-pages' && pages.deployment_branch_policy?.protected_branches === true,
    'Restrict github-pages to protected branches',
  );
  assert(
    pages.protection_rules?.some(
      (rule) => rule.type === 'required_reviewers' && rule.reviewers?.length > 0,
    ),
    'Require a deployment reviewer',
  );
}

if (import.meta.main) {
  const digest = treeDigest();
  if (process.argv[2] === '--digest') console.log(digest);
  else {
    authorize(process.env);
    await checkProtection(process.env);
    assert.equal(digest, process.env.VERIFIED_DIGEST, 'Site changed after verification');
    console.log('Verified site tree SHA-256', digest);
  }
}
