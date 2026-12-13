import { it, expect } from 'vitest';
import { validatePublication, seriesOf } from '../../src/lib/publication';
const post = (part: number, draft = false, approved = true) => ({
  data: { series: 'Example', part, draft, approved, published: new Date(0), updated: new Date(0) },
});
it('requires approval, unique parts and manual release of future articles', () => {
  expect(() => validatePublication([post(1, false, false)])).toThrow(/approval/);
  expect(() => validatePublication([post(1), post(1)])).toThrow(/Duplicate/);
  const future = post(1);
  future.data.published = new Date(Date.now() + 172800000);
  expect(() => validatePublication([future])).toThrow(/Future/);
});
it('orders only approved series entries without revealing private positions', () => {
  const entries = seriesOf([post(3), post(1), post(2, true), post(4, false, false)], 'Example');
  expect(entries.map((e) => e.data.part)).toEqual([1, 3]);
});
it('uses the Nairobi calendar date during the UTC rollover', () => {
  const entry = post(1);
  entry.data.published = new Date('2026-01-02');
  expect(() => validatePublication([entry], new Date('2026-01-01T21:05:00Z'))).not.toThrow();
  expect(() => validatePublication([entry], new Date('2026-01-01T20:59:00Z'))).toThrow(/Future/);
});
