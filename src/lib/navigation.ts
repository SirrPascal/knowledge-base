export const sections = {
  knowledge: ['Knowledge', 'knowledge/'],
  courses: ['Courses', 'journey/#courses'],
  guides: ['Protocol reading guides', 'protocols/'],
  resources: ['Resources', 'resources/'],
  explorer: ['Protocol Explorer', 'protocol-explorer/'],
  simulator: ['Simulation scenarios', 'simulator/'],
  labs: ['Labs', 'labs/'],
  tools: ['Engineering tools', 'tools/'],
  projects: ['Projects', 'projects/'],
  journey: ['Journey', 'journey/'],
  blog: ['Blog', 'blog/'],
  about: ['About', 'about/'],
  contact: ['Contact', 'contact/'],
} as const;

export const primary = [
  {
    name: 'Learn',
    entries: [sections.knowledge, sections.courses, sections.guides, sections.resources],
  },
  {
    name: 'Practice',
    entries: [sections.explorer, sections.simulator, sections.labs, sections.tools],
  },
  { name: 'Projects', entries: [sections.projects] },
  { name: 'Journey', entries: [sections.journey] },
  { name: 'Blog', entries: [sections.blog] },
];

export function sectionFor(path: string) {
  const root = path.split('/').filter(Boolean)[0] ?? '';
  if (['courses', 'modules', 'lessons', 'exercises', 'assessments'].includes(root))
    return sections.courses;
  if (['milestones', 'competencies', 'evidence'].includes(root)) return sections.journey;
  if (root === 'tags') return sections.knowledge;
  return Object.values(sections).find(([, href]) => href === root + '/');
}
