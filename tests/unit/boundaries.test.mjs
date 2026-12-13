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
