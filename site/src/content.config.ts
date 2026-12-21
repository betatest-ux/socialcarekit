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

// Who the content is for (see src/lib/audience.ts). Empty means everyone.
const audList = z.array(z.string()).nullish().transform((v) => (v ?? []).filter((s) => s && s.trim()));

const articleSchema = z.object({
    title: z.string(),
    settings: audList,
    nations: audList,
    meta_description: z.preprocess(blank, z.string().max(320).optional().default('')),
    summary: optText,
    key_legislation: z.array(z.string()).nullish().transform((v) => v ?? []),
    draft: z.boolean().default(false),
    published: optDate,
    updated: optDate,
    review_due: optDate,
    // Named author and reviewer: ids from src/data/people.json (editor: Data → People).
    author: optText,
    reviewer: optText,
    last_reviewed: optDate,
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
    settings: audList,
    nations: audList,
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
    settings: audList,
    nations: audList,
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

// Free online courses: modules with a knowledge check each, then a final assessment
// marked by the Worker, which issues a signed certificate of completion.
const courses = defineCollection({
  loader: glob({ base: './src/content/courses', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    settings: audList,
    nations: audList,
    meta_description: z.preprocess(blank, z.string().max(320).optional().default('')),
    summary: optText,
    level: z.preprocess(blank, z.string().optional().default('Awareness')),
    audience: optText,
    hours: z.coerce.number().min(0.25).max(20),
    order: z.coerce.number().default(100),
    version: z.preprocess(blank, z.coerce.string().optional().default('1.0')),
    pass_mark: z.coerce.number().min(50).max(100).default(80),
    // Typical refresh period, used when the certificate is added to My Training Record (0 = one-off).
    refresh_months: z.preprocess(blank, z.coerce.number().int().min(0).max(60).optional().default(12)),
    reviewed_by: optText,
    reviewer_role: optText,
    last_reviewed: optDate,
    review_due: optDate,
    draft: z.boolean().default(false),
    outcomes: z.array(z.string()).nullish().transform((v) => (v ?? []).filter((o) => o.trim())),
    standards: z.array(z.string()).nullish().transform((v) => (v ?? []).filter((o) => o.trim())),
    modules: z
      .array(z.object({ title: z.string(), minutes: z.coerce.number().optional(), body: z.string(), check: quiz }))
      .min(1),
    assessment: quiz.refine((q) => q.length >= 5, 'The final assessment needs at least 5 questions'),
  }),
});

// Offers, discounts and support for care workers and carers at /offers/. An offer is left off the
// site after its closing date (when the site is built, and in the browser: site.js), and before its start date.
const OFFER_CATEGORIES = ['discount-card', 'days-out', 'travel', 'money', 'tax', 'work-rights', 'health', 'support'] as const;
const OFFER_AUDIENCES = ['care-worker', 'unpaid-carer', 'foster-carer', 'social-worker'] as const;
const offers = defineCollection({
  loader: glob({ base: './src/content/offers', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    provider: optText,
    headline: z.string(),
    category: z.enum(OFFER_CATEGORIES),
    audience: z.array(z.enum(OFFER_AUDIENCES)).nullish().transform((v) => v ?? []),
    nations: audList,
    cost: optText,
    eligibility: optText,
    url: z.string().url(),
    url_label: optText,
    image: optText,
    image_alt: optText,
    featured: z.boolean().default(false),
    order: z.preprocess(blank, z.coerce.number().optional().default(50)),
    starts: optDate,
    expires: optDate,
    verified_on: optDate,
    review_due: optDate,
    meta_description: z.preprocess(blank, z.string().max(320).optional().default('')),
    draft: z.boolean().default(false),
  }),
});

export const collections = { guides, rights, templates, pages, topics, courses, offers };
