import { z } from 'zod';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const RESERVED_WORK_SLUGS = new Set(['comics', 'illustrations', 'sketchbook', 'index']);
export const RESERVED_JOURNAL_SLUGS = new Set(['index']);

const MEDIA_PATH_REGEX = /^\/media\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp)$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidCalendarDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isValidSlug(slug: string, maxLength = 80): boolean {
  return slug.length > 0 && slug.length <= maxLength && SLUG_REGEX.test(slug);
}

export const dateStringSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, {
    message: 'Must be a valid calendar date in YYYY-MM-DD format',
  });

export const mediaPathSchema = z
  .string()
  .trim()
  .refine((val) => MEDIA_PATH_REGEX.test(val) && !val.includes('..'), {
    message: 'Must be a canonical media path like /media/example.webp (no subdirectories or traversal)',
  });

export const imageRefSchema = z
  .object({
    src: mediaPathSchema,
    alt: z.string().trim().min(1).max(500),
    caption: z.string().trim().max(500).optional(),
    credit: z.string().trim().max(300).optional(),
  })
  .strict();

/** `focus`: a wide cover fills its card instead of leaving blank paper; this is the part to keep, in % from the left. */
export const coverSchema = imageRefSchema.extend({ focus: z.number().min(0).max(100).optional() }).strict();

export const creditSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    role: z.string().trim().min(1).max(100),
    license: z.string().trim().min(1).max(300),
  })
  .strict();

export const workCategorySchema = z.enum(['comic', 'illustration', 'sketchbook']);
export const journalCategorySchema = z.enum(['travel', 'photo', 'note']);

export const workPageSchema = z
  .object({
    image: imageRefSchema,
    description: z.string().max(20000).optional(),
  })
  .strict();

export const workSectionSchema = z
  .object({
    heading: z.string().trim().min(1).max(120),
    headingZh: z.string().trim().max(60).optional(),
    text: z.string().max(20000).optional(),
    pages: z.array(workPageSchema).min(1).max(50),
  })
  .strict();

export const workSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    summary: z.string().trim().min(1).max(500),
    /** Omit when the real date is unknown: never invent one. */
    date: dateStringSchema.optional(),
    /** Position among works without a date, which follow the dated ones. */
    order: z.number().int().min(0).max(9999).optional(),
    category: workCategorySchema,
    cover: coverSchema,
    credits: z.array(creditSchema).min(1).max(20),
    intro: z.string().max(20000).optional(),
    /** The story is not finished: the reader does not close with "The end". */
    ongoing: z.boolean().optional(),
    sections: z.array(workSectionSchema).min(1).max(20),
  })
  .strict();

/**
 * Journal schema is intentionally minimal and aligned with `.pages.yml`:
 * required fields are exactly what the single Pages CMS test form exposes.
 */
export const journalSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    date: dateStringSchema,
    image: mediaPathSchema,
    imageAlt: z.string().trim().min(1).max(500),
    body: z.string().trim().min(1).max(20000),
    summary: z.string().trim().max(500).optional(),
    caption: z.string().trim().max(500).optional(),
    category: journalCategorySchema.optional(),
    credits: z.array(creditSchema).max(20).optional(),
  })
  .strict();

export const contactLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    url: z
      .string()
      .trim()
      .refine(
        (val) => {
          try {
            const parsed = new URL(val);
            return parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
          } catch {
            return false;
          }
        },
        { message: 'Contact link must be an HTTPS or mailto URL' }
      ),
  })
  .strict();

export const siteSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    author: z.string().trim().min(1).max(120),
    language: z.string().trim().min(2).max(20),
    homeIntro: z.string().trim().min(1).max(400),
    copyright: z.string().trim().min(1).max(400),
    aboutNote: z.string().trim().min(1).max(1000),
    portrait: imageRefSchema.optional(),
    contactNote: z.string().trim().min(1).max(1000),
    contactLinks: z.array(contactLinkSchema).max(12),
  })
  .strict();

export type ImageRef = z.infer<typeof imageRefSchema>;
export type Credit = z.infer<typeof creditSchema>;
export type WorkCategory = z.infer<typeof workCategorySchema>;
export type JournalCategory = z.infer<typeof journalCategorySchema>;
export type WorkEntry = z.infer<typeof workSchema>;
export type JournalEntry = z.infer<typeof journalSchema>;
export type SiteSettings = z.infer<typeof siteSchema>;
