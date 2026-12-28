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

  return articleSchema.parse({
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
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
