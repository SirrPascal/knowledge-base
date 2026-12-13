import { it, expect } from 'vitest';
import { ancestors, progress, sequence } from '../../src/lib/learning';
import { validate } from '../../src/lib/validation';
const lesson = (key: string, prerequisites: string[] = [], visibility = 'public') => ({
  collection: 'knowledge',
  data: {
    key,
    slug: key,
    draft: false,
    related: [],
    visibility,
    prerequisites,
    published: new Date(0),
    updated: new Date(0),
  },
});
it('resolves any depth', () =>
  expect(ancestors('ip/v6/routing/ospf')).toEqual([
    'ip',
    'ip/v6',
    'ip/v6/routing',
    'ip/v6/routing/ospf',
  ]));
it('only prohibits prerequisite cycles', () => {
  expect(() => validate([lesson('x', ['y']), lesson('y', ['x'])])).toThrow(/Circular/);
  expect(
    validate(
      [lesson('x'), lesson('y')].map((e, i) => ({
        ...e,
        data: { ...e.data, related: [i ? 'x' : 'y'] },
      })),
    ),
  ).toHaveLength(2);
});
it('never discloses private records through previews or prerequisites', () => {
  const hidden = lesson('x', [], 'private');
  expect(validate([hidden], true)).toEqual([]);
  expect(() => validate([hidden, lesson('y', ['x'])])).toThrow(/reference/);
});
it('orders lessons, counts planned topics, deduplicates verified competencies', () => {
  const tree = sequence(
    [2, 1].map((order) => ({
      collection: 'lessons',
      data: { key: String(order), parent: 'm', order, complete: order === 2 },
    })),
  );
  expect(tree.children('m')[0]?.data.key).toBe('1');
  expect(
    progress([
      ...tree.descendants('m'),
      { collection: 'modules', data: { key: 'm', planned: ['next'] } },
      ...[true, true, false].map((verified, i) => ({
        collection: 'evidence',
        data: { key: String(i), parent: 'skill', verified, independent: !verified },
      })),
    ]),
  ).toMatchObject({ available: 2, total: 3, lessons: 1, demonstrated: 1, independent: 0 });
});
