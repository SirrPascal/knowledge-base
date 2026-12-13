import { describe, it, expect } from 'vitest';
import { validate } from '../../src/lib/validation';
import { schemas } from '../../src/lib/schemas';
import { slugify } from '../../src/lib/urls';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
const record = (key: string, draft = false, related: string[] = []) => ({
  collection: 'knowledge',
  data: {
    key,
    draft,
    related,
    slug: key,
    published: new Date('2026-01-02'),
    updated: new Date('2026-01-02'),
  },
});
describe('Publication boundaries', () => {
  it('hides drafts unless explicitly requested', () => {
    const rows = [record('one'), record('two', true, ['one'])];
    expect(validate(rows)).toHaveLength(1);
    expect(validate(rows, true)).toHaveLength(2);
  });
  it('rejects duplicate keys and duplicate routes', () => {
    expect(() => validate([record('one'), record('one')])).toThrow(/Duplicate key/);
    const other = record('two');
    other.data.slug = 'one';
    expect(() => validate([record('one'), other])).toThrow(/slug/);
  });
  it('prevents links to missing, self and unpublished records', () => {
    for (const target of ['one', 'two', 'missing'])
      expect(() => validate([record('one', false, [target]), record('two', true)])).toThrow(
        /reference/,
      );
  });
  it('rejects impossible dates and invalid milestone parents', () => {
    const entry = record('one');
    entry.data.updated = new Date('2025-12-01');
    expect(() => validate([entry])).toThrow(/before/);
    expect(() => validate([{ ...record('two'), collection: 'milestones' }])).toThrow(/path/);
  });
  it('rejects malformed frontmatter', () => {
    expect(schemas.knowledge.safeParse({ title: 'Only a title' }).success).toBe(false);
    expect(slugify('Métrics / A & B')).toBe('metrics-a-b');
  });
});
const commands = {
  course: 'courses',
  module: 'modules',
  lesson: 'lessons',
  exercise: 'exercises',
  assessment: 'assessments',
  competency: 'competencies',
  evidence: 'evidence',
  note: 'knowledge',
  lab: 'labs',
  project: 'projects',
  post: 'blog',
  path: 'journey',
  milestone: 'milestones',
  resource: 'resources',
  report: 'labs',
} as const;
for (const [kind, section] of Object.entries(commands)) {
  it('creates a valid ' + kind + ' draft and refuses overwrites', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'engineering-hub-'));
    const run = () =>
      execFileSync(process.execPath, [resolve('scripts/new.mjs'), kind, 'Lab: "One"'], {
        cwd,
        stdio: 'pipe',
      });
    run();
    const source = readFileSync(join(cwd, 'src/content', section, 'lab-one.md'), 'utf8');
    const data = schemas[section as keyof typeof schemas].parse(parse(source.split('---')[1]!));
    expect(data.title).toBe('Lab: "One"');
    expect(data.draft).toBe(true);
    expect(() => run()).toThrow(/EEXIST/);
  });
}
