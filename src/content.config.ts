import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { schemas, type Section } from './lib/schemas';
function files(name: Section) {
  return glob({
    pattern: ['**/*.md', '**/*.mdx', '!**/_private/**'],
    base: './src/content/' + name,
    generateId: ({ entry }) => entry,
  });
}
export const collections = {
  courses: defineCollection({ loader: files('courses'), schema: schemas.courses }),
  modules: defineCollection({ loader: files('modules'), schema: schemas.modules }),
  lessons: defineCollection({ loader: files('lessons'), schema: schemas.lessons }),
  exercises: defineCollection({ loader: files('exercises'), schema: schemas.exercises }),
  assessments: defineCollection({ loader: files('assessments'), schema: schemas.assessments }),
  competencies: defineCollection({ loader: files('competencies'), schema: schemas.competencies }),
  evidence: defineCollection({ loader: files('evidence'), schema: schemas.evidence }),
  knowledge: defineCollection({ loader: files('knowledge'), schema: schemas.knowledge }),
  journey: defineCollection({ loader: files('journey'), schema: schemas.journey }),
  milestones: defineCollection({ loader: files('milestones'), schema: schemas.milestones }),
  labs: defineCollection({ loader: files('labs'), schema: schemas.labs }),
  projects: defineCollection({ loader: files('projects'), schema: schemas.projects }),
  blog: defineCollection({ loader: files('blog'), schema: schemas.blog }),
  resources: defineCollection({ loader: files('resources'), schema: schemas.resources }),
};
