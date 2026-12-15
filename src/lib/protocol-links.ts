import { expansion } from '../explorer/expansion';
import { lessons } from '../explorer/catalog';
import { scenarios, voipLab } from '../explorer/scenarios';
import { protocols } from '../protocols/model';
import { registry } from '../tools/registry';

export const workspacePath = (id: string, scenario?: string) =>
  'protocol-explorer/#' + id + '/1/1' + (scenario ? '/' + scenario : '');

export const exchanges = [...lessons, voipLab];
export const interactiveRecords = exchanges.flatMap((lesson) => [
  {
    path: workspacePath(lesson.id),
    section: 'Interactive lesson',
    title: lesson.name + ' · ' + lesson.fullName,
    description: lesson.purpose,
  },
  ...scenarios
    .filter((s) => s.lessons.includes(lesson.id))
    .map((s) => ({
      path: workspacePath(lesson.id, s.id),
      section: 'Scenario',
      title: lesson.name + ' · ' + s.title,
      description: s.symptom,
    })),
]);

type Stage = 'Understand' | 'Visualize' | 'Experiment' | 'Troubleshoot' | 'Implement' | 'Validate';
export type LearningLink = { stage: Stage; label: string; path: string };
export const relatedActivities: Record<
  string,
  { tool?: string; lab?: string; assessment?: string }
> = {
  arp: { tool: 'arp', lab: 'basic-routing-switching', assessment: 'trace-fault-review' },
  ipv4: { tool: 'ipv4' },
  ipv6: { tool: 'ipv6' },
  ethernet: { tool: 'ethernet' },
};
export function learningLinks(
  id: string,
  publicEntries: ReadonlyMap<string, { path: string; title: string }>,
) {
  const lesson = exchanges.find((l) => l.id === id);
  if (!lesson) return [];
  const result: LearningLink[] = [];
  if (protocols.some((p) => p.id === id))
    result.push({
      stage: 'Understand',
      label: 'Read the ' + lesson.name + ' guide',
      path: 'protocols/' + id + '/',
    });
  result.push({
    stage: 'Visualize',
    label: 'Watch the ' + lesson.name + ' exchange',
    path: workspacePath(id),
  });
  const relatedId = expansion.find(({ base }) => base.id === id)?.related;
  const related = exchanges.find((other) => other.id === relatedId);
  if (related)
    result.push({
      stage: 'Understand',
      label: 'Explore ' + related.name,
      path: workspacePath(related.id),
    });
  const activity = relatedActivities[id];
  const tool = registry.find((t) => t.slug === activity?.tool);
  if (tool)
    result.push({ stage: 'Experiment', label: tool.title, path: 'tools/' + tool.slug + '/' });
  for (const s of scenarios.filter((s) => s.lessons.includes(id)))
    result.push({ stage: 'Troubleshoot', label: s.title, path: workspacePath(id, s.id) });
  for (const [stage, key] of [
    ['Implement', activity?.lab],
    ['Validate', activity?.assessment],
  ] as const) {
    const entry = key && publicEntries.get(key);
    if (entry) result.push({ stage, label: entry.title, path: entry.path });
  }
  return result;
}
