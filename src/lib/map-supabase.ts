import { articleSchema, authorSchema, categorySchema, topicSchema } from "./schema";
import type { Article, Author, Category, Topic } from "../types/article";

interface ArticleTagRow {
  topic_slug: string;
  position: number;
}

export interface ArticleRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: unknown;
  key_takeaways?: unknown;
  faq?: unknown;
  category_slug: string;
  author_slug: string;
  cover_image: string;
  cover_kind: string;
  image_alt: string;
  status: string;
  featured: boolean;
  published_at: string;
  updated_at: string;
  seo_title: string;
  seo_description: string;
  legacy_numeric_id: number | null;
  article_tags: ArticleTagRow[] | null;
}

function asDateString(value: string): string {
  return value.slice(0, 10);
}

export function mapArticleRow(row: ArticleRow): Article {
  const tags = [...(row.article_tags ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((tag) => tag.topic_slug);

  const keyTakeaways = Array.isArray(row.key_takeaways)
    ? row.key_takeaways.filter(
        (item): item is string => typeof item === "string" && item.trim().length > 0,
      )
    : [];

  const faq = Array.isArray(row.faq)
    ? row.faq.filter(
        (item): item is { question: string; answer: string } =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as { question?: unknown }).question === "string" &&
          typeof (item as { answer?: unknown }).answer === "string" &&
          (item as { question: string }).question.trim().length > 0 &&
          (item as { answer: string }).answer.trim().length > 0,
      )
    : [];

  return articleSchema.parse({
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    ...(keyTakeaways.length ? { keyTakeaways } : {}),
    ...(faq.length ? { faq } : {}),
    category: row.category_slug,
    author: row.author_slug,
    coverImage: row.cover_image,
    coverKind: row.cover_kind,
    imageAlt: row.image_alt,
    tags,
    status: row.status,
    featured: row.featured,
    publishedAt: asDateString(row.published_at),
    updatedAt: asDateString(row.updated_at),
    seo: {
      title: row.seo_title,
      description: row.seo_description,
    },
    legacyNumericId: row.legacy_numeric_id ?? 0,
  });
}

export function mapCategoryRow(row: {
  slug: string;
  name: string;
  nav_label: string;
}): Category {
  return categorySchema.parse({
    slug: row.slug,
    name: row.name,
    navLabel: row.nav_label,
  });
}

export function mapAuthorRow(row: {
  slug: string;
  name: string;
  bio: string;
}): Author {
  return authorSchema.parse(row);
}

export function mapTopicRow(row: { slug: string; label: string }): Topic {
  return topicSchema.parse(row);
}
