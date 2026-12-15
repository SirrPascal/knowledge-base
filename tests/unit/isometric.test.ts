import { it, expect } from 'vitest';
import { lessons } from '../../src/explorer/catalog';
import { inspect, topology } from '../../src/explorer/lab/scene';
import { roles, model } from '../../src/explorer/lab/models';
it('routes each HTTP frame through a physical port without adding protocol events', () => {
  const l = lessons.find((l) => l.id === 'http')!,
    s = topology(l);
  expect(s.links).toHaveLength(3);
  expect(l.packets).toHaveLength(7);
  for (const p of l.packets) expect(s.path(p)).toEqual([p.from, 'lan', p.to]);
  expect(inspect(l, 0, -1, '0')['Client DNS cache']).toBe('Empty');
  expect(inspect(l, 1, 1, '0')['Client DNS cache']).toContain('192.0.2.30');
  expect(inspect(l, 1, 0, 'lan')['Source MACs learned']).toContain('Browser');
  expect(inspect(l, 1, 0, 'lan')['Source MACs learned']).not.toContain('DNS resolver');
  expect(inspect(l, 4, -1, '2')['HTTP exchange']).toContain('200 OK');
});
it('provides finite models and resolvable links for every approved lesson', () => {
  for (const r of roles)
    for (const part of model(r)) {
      expect(part.every(Number.isFinite)).toBe(true);
      expect(part.slice(3, 6).every((x) => x > 0)).toBe(true);
    }
  for (const lesson of lessons) {
    const s = topology(lesson);
    for (const [a, b] of s.links)
      for (const id of [a, b])
        expect(s.devices.some((d) => d.id === id && d.point.every(Number.isFinite))).toBe(true);
  }
});
it('keeps a firewall drop at the firewall when an access switch is added', async () => {
  const { scenarioLesson, voipLab } = await import('../../src/explorer/scenarios');
  const lab = scenarioLesson(voipLab, 'voip-one-way'),
    index = lab.packets.findIndex((p) => p.info === 'Return media to desk phone'),
    p = lab.packets[index]!;
  expect(topology(lab).path(p)).toEqual(['3', '2', 'lan', '0']);
  expect(inspect(lab, p.stage, index, '2')['Media policy']).toBe('Deny negotiated return flow');
  expect(inspect(lab, p.stage, index, '0')['Latest observation']).not.toBe(p.info);
});
