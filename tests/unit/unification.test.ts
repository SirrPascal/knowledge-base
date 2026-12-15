import { expect, test } from 'vitest';
import { sectionFor, sections } from '../../src/lib/navigation';
import { interactiveRecords, learningLinks } from '../../src/lib/protocol-links';
import { lessons } from '../../src/explorer/catalog';
import { scenarios, voipLab } from '../../src/explorer/scenarios';

test('courses and professional records retain distinct navigation ownership', () => {
  for (const family of ['courses', 'modules', 'lessons', 'exercises', 'assessments'])
    expect(sectionFor(family + '/example/')).toBe(sections.courses);
  for (const family of ['journey', 'competencies', 'milestones', 'evidence'])
    expect(sectionFor(family + '/example/')).toBe(sections.journey);
  expect(sectionFor('protocols/arp/')).toBe(sections.guides);
  expect(sectionFor('protocol-explorer/')).toBe(sections.explorer);
});

test('every indexable interactive destination resolves to a real lesson and supported variant', () => {
  expect(new Set(interactiveRecords.map((r) => r.path)).size).toBe(interactiveRecords.length);
  for (const lesson of [...lessons, voipLab])
    expect(
      interactiveRecords.some((r) => r.path === 'protocol-explorer/#' + lesson.id + '/1/1'),
    ).toBe(true);
  for (const r of interactiveRecords) {
    const [id, stage, packet, variant] = r.path.split('#')[1]!.split('/');
    const lesson = [...lessons, voipLab].find((l) => l.id === id)!;
    expect(lesson.stages[Number(stage) - 1]).toBeDefined();
    expect(lesson.packets[Number(packet) - 1]).toBeDefined();
    if (variant) expect(scenarios.find((s) => s.id === variant)?.lessons).toContain(id);
  }
});
test('the ARP path only emits optional activities when their catalog entries are visible', () => {
  const published = new Map([
    ['basic-routing-switching', { path: 'labs/basic-routing-switching/', title: 'Two subnets' }],
    ['trace-fault-review', { path: 'assessments/trace-fault-review/', title: 'Review' }],
  ]);
  expect(learningLinks('arp', published).map((a) => a.stage)).toEqual([
    'Understand',
    'Visualize',
    'Experiment',
    'Troubleshoot',
    'Implement',
    'Validate',
  ]);
  expect(learningLinks('arp', new Map()).map((a) => a.stage)).not.toContain('Implement');
  expect(learningLinks('tcp', published).map((a) => a.stage)).toEqual([
    'Understand',
    'Visualize',
    'Troubleshoot',
  ]);
});
