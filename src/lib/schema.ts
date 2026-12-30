import { z } from "zod";

export const articleSeoSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});

export const articleFaqItemSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const articleSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  excerpt: z.string().min(1),
  content: z.array(z.string().min(1)).min(1),
  keyTakeaways: z.array(z.string().min(1)).optional(),
  faq: z.array(articleFaqItemSchema).optional(),
  category: z.string().min(1),
  author: z.string().min(1),
  coverImage: z.string().min(1),
  coverKind: z.enum(["manga", "instagram"]),
  imageAlt: z.string().min(1),
  tags: z.array(z.string().min(1)),
  status: z.enum(["draft", "published"]),
  featured: z.boolean(),
  publishedAt: z.string().min(1),
  updatedAt: z.string().min(1),
  seo: articleSeoSchema,
  legacyNumericId: z.number().int().nonnegative(),
});

export const articlesSchema = z.array(articleSchema);

export const categorySchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  navLabel: z.string().min(1),
});

export const authorSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  bio: z.string().min(1),
});

export const topicSchema = z.object({
  slug: z.string().min(1),
  label: z.string().min(1),
});
