import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { journalSchema, workSchema } from '../schema/content';

const work = defineCollection({
  loader: glob({
    pattern: '*.json',
    base: './content/work',
    generateId: ({ entry }) => entry.replace(/\.json$/i, ''),
  }),
  schema: workSchema,
});

const journal = defineCollection({
  loader: glob({
    pattern: '*.json',
    base: './content/journal',
    generateId: ({ entry }) => entry.replace(/\.json$/i, ''),
  }),
  schema: journalSchema,
});

export const collections = { work, journal };
