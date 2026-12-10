import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const quiz = z
  .array(
    z.object({
      question: z.string(),
      answers: z.array(z.object({ text: z.string(), correct: z.boolean().default(false) })).min(2).max(6)
        .refine((a) => a.filter((x) => x.correct).length === 1, 'Each quiz question needs exactly one right answer'),
      explanation: z.string().optional().default(''),
    }),
  )
  .optional()
  .default([]);

const articleSchema = z.object({
    title: z.string(),
    meta_description: z.string().max(320).optional().default(''),
    summary: z.string().optional().default(''),
    key_legislation: z.array(z.string()).optional().default([]),
    draft: z.boolean().default(false),
    published: z.coerce.date().optional(),
    updated: z.coerce.date().optional(),
    review_due: z.coerce.date().optional(),
    quiz,
});

const guides = defineCollection({ loader: glob({ base: './src/content/guides', pattern: '*.md' }), schema: articleSchema });
const rights = defineCollection({ loader: glob({ base: './src/content/rights', pattern: '*.md' }), schema: articleSchema });

const templates = defineCollection({
  loader: glob({ base: './src/content/templates', pattern: '*.json' }),
  schema: z.object({
    title: z.string(),
    regulator: z.enum(['ofsted', 'cqc', 'both']),
    category: z.string(),
    format: z.enum(['docx', 'pdf', 'xlsx']),
    file: z.string().startsWith('/files/'),
    description: z.string().optional().default(''),
    supports: z.string().optional().default(''),
    last_reviewed: z.coerce.date().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { guides, rights, templates };
