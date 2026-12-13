import { expect, it } from 'vitest';
import { authorize } from '../../scripts/release.mjs';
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
  ])
    expect(() => authorize({ ...valid, SITE_URL: url, APPROVED_URL: url })).toThrow();
});
