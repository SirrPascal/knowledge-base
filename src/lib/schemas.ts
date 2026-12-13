import { z } from 'astro/zod';
import taxonomy from '../config/taxonomy.json';
const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const external = z.url({ protocol: /^https?$/ });
const file = text.regex(/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.[a-zA-Z0-9]+$/);
const link = z.object({ label: text, url: external });
const date = z.union([z.date(), z.iso.date().transform((s) => new Date(s))]);
const base = z.object({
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
const states = [
  'Not started',
  'Studying',
  'Understood',
  'Practised',
  'Independent',
  'Proficient',
  'Advanced',
] as const;
export const schemas = {
  knowledge: base
    .required({ domain: true, topic: true, difficulty: true })
    .extend({ subtopic: slug.optional() }),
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
  blog: base.extend({ category: z.enum(taxonomy.blogCategories) }),
  resources: base.extend({ format: z.enum(taxonomy.resources), source: external }),
};
export type Section = keyof typeof schemas;
export const sections = Object.keys(schemas) as Section[];
