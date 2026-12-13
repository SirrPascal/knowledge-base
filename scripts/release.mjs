import assert from 'node:assert/strict';
import { isIP } from 'node:net';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
export function authorize({ SITE_URL, APPROVED_URL, GITHUB_SHA, APPROVED_SHA }) {
  const url = new URL(SITE_URL);
  assert.equal(url.href, APPROVED_URL, 'Enter the exact canonical URL approved for release');
  assert(
    url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash,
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
if (import.meta.main) {
  authorize(process.env);
  const hash = createHash('sha256');
  for (const file of readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name))
    .sort()) {
    const h = createHash('sha256').update(readFileSync(file)).digest('hex');
    hash.update(file + '\0' + h + '\n');
  }
  console.log('Verified site tree SHA-256', hash.digest('hex'));
}
