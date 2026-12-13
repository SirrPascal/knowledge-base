import formats from '../config/formats.json' with { type: 'json' };
import { z } from 'astro/zod';
import { relationTypes } from './learning.ts';
import taxonomy from '../config/taxonomy.json' with { type: 'json' };
const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const external = z.url({ protocol: /^https?$/ });
const file = text.regex(/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.[a-zA-Z0-9]+$/);
const link = z.object({ label: text, url: external });
const date = z.union([z.date(), z.iso.date().transform((s) => new Date(s))]);
const states = [
  'Not started',
  'Studying',
  'Understood',
  'Practised',
  'Independent',
  'Proficient',
  'Advanced',
] as const;
const base = z.object({
  visibility: z.enum(['public', 'private', 'instructor', 'planned']).default('public'),
  created: date.optional(),
  studied: date.optional(),
  reviewed: date.optional(),
  learningState: z.enum(states).optional(),
  prerequisites: z.array(slug).default([]),
  relations: z.array(z.object({ type: z.enum(relationTypes), target: slug })).default([]),
  objectives: z.array(text).default([]),
  criteria: z.array(text).default([]),
  skills: z.array(slug).default([]),
  key: slug,
  slug,
  title: text,
  description: text,
  published: date,
  updated: date,
  draft: z.boolean(),
  tags: z.array(slug).default([]),
  related: z.array(slug).default([]),
  references: z.array(link).default([]),
  cover: file.optional(),
  domain: z.enum(Object.keys(taxonomy.domains)).optional(),
  topic: slug.optional(),
  difficulty: z.enum(['Introductory', 'Intermediate', 'Advanced']).optional(),
  icon: z
    .enum([
      'terminal',
      'network',
      'braces',
      'code',
      'activity',
      'router',
      'book',
      'layers',
      'path',
      'lab',
    ])
    .default('book'),
});
const ordered = base.extend({
  parent: slug,
  order: z.number().int().positive(),
  complete: z.boolean().default(false),
});
const task = ordered.extend({ deliverables: z.array(text).min(1) });
export const schemas = {
  courses: ordered.extend({ phase: z.enum(['Active', 'Planned', 'Complete']).default('Active') }),
  modules: ordered.extend({ planned: z.array(text).default([]) }),
  lessons: ordered,
  exercises: task,
  assessments: task.extend({ method: text, result: text.optional() }),
  competencies: base.extend({ state: z.enum(states) }),
  evidence: base.extend({
    parent: slug,
    kind: text,
    outcome: text,
    verified: z.boolean(),
    independent: z.boolean().default(false),
  }),
  knowledge: base
    .required({ domain: true, topic: true, difficulty: true })
    .extend({ subtopic: text.regex(/^[a-z0-9]+(?:[-/][a-z0-9]+)*$/).optional() }),
  journey: base.extend({ order: z.number().int().nonnegative().default(99) }),
  milestones: base.extend({
    path: slug,
    state: z.enum(states),
    assessments: z.array(link).default([]),
  }),
  labs: base.extend({
    category: z.enum(taxonomy.labCategories),
    status: z.enum(['Learning exercise', 'Planned', 'In progress', 'Documented']),
    environment: text,
    downloads: z.array(link.extend({ url: z.union([external, file]) })).default([]),
  }),
  projects: base.extend({
    stack: z.array(text),
    status: z.enum(['Concept', 'In progress', 'Prototype', 'Released', 'Archived']),
    featured: z.boolean().default(false),
    source: external.optional(),
  }),
  blog: base.extend({
    category: z.enum(taxonomy.blogCategories),
    format: z.enum(Object.keys(formats)).default('Engineering note'),
    series: text.optional(),
    part: z.number().int().positive().optional(),
    approved: z.boolean().default(false),
    tools: z.array(slug).default([]),
    revisions: z.array(text).default([]),
  }),
  resources: base.extend({ format: z.enum(taxonomy.resources), source: external }),
};
export type Section = keyof typeof schemas;
export const sections = Object.keys(schemas) as Section[];
