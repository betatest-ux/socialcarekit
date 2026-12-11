import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// The editor may save an empty optional field as "" or null; treat that as "not set".
const blank = (v: unknown) => (v === '' || v === null ? undefined : v);
const optDate = z.preprocess(blank, z.coerce.date().optional());
const optText = z.preprocess(blank, z.string().optional().default(''));

const quiz = z
  .array(
    z.object({
      question: z.string(),
      answers: z.array(z.object({ text: z.string(), correct: z.boolean().default(false) })).min(2).max(6)
        .refine((a) => a.filter((x) => x.correct).length === 1, 'Each quiz question needs exactly one right answer'),
      explanation: optText,
    }),
  )
  .nullish()
  .transform((v) => v ?? []);

const articleSchema = z.object({
    title: z.string(),
    meta_description: z.preprocess(blank, z.string().max(320).optional().default('')),
    summary: optText,
    key_legislation: z.array(z.string()).nullish().transform((v) => v ?? []),
    draft: z.boolean().default(false),
    published: optDate,
    updated: optDate,
    review_due: optDate,
    quiz,
    // Shown under the article and given to search engines as FAQ structured data.
    faqs: z
      .array(z.object({ question: z.string(), answer: z.string() }))
      .nullish()
      .transform((v) => (v ?? []).filter((f) => f.question.trim() && f.answer.trim())),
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
    description: optText,
    supports: optText,
    last_reviewed: optDate,
    review_due: optDate,
    draft: z.boolean().default(false),
  }),
});

// Extra pages the editor creates at /<file name>/ (for example /training-offers/).
const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.preprocess(blank, z.string().max(320).optional().default('')),
    draft: z.boolean().default(false),
    noindex: z.boolean().default(false),
    show_in_footer: z.boolean().default(false),
    footer_label: optText,
    updated: optDate,
  }),
});

// Topic hubs at /topics/<name>/: a short introduction plus hand-picked guides, rights articles,
// tools and templates, and where to get help. Unknown names are skipped (and listed in the build log).
const slugList = z.array(z.string()).nullish().transform((v) => (v ?? []).filter((s) => s && s.trim()));
const topics = defineCollection({
  loader: glob({ base: './src/content/topics', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    meta_description: z.preprocess(blank, z.string().max(320).optional().default('')),
    summary: optText,
    order: z.preprocess(blank, z.coerce.number().optional().default(50)),
    draft: z.boolean().default(false),
    updated: optDate,
    guides: slugList,
    rights: slugList,
    tools: slugList,
    templates: slugList,
    help: z
      .array(z.object({ name: z.string(), detail: optText, url: optText }))
      .nullish()
      .transform((v) => (v ?? []).filter((h) => h.name.trim())),
  }),
});

export const collections = { guides, rights, templates, pages, topics };
