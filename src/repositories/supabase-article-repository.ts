import type { SupabaseClient } from "@supabase/supabase-js";
import { mapArticleRow, type ArticleRow } from "../lib/map-supabase";
import type { Article, ArticleRepository } from "../types/article";

const ARTICLE_SELECT_BASE = `
  id,
  slug,
  title,
  excerpt,
  content,
  category_slug,
  author_slug,
  cover_image,
  cover_kind,
  image_alt,
  status,
  featured,
  published_at,
  updated_at,
  seo_title,
  seo_description,
  legacy_numeric_id,
  article_tags ( topic_slug, position )
`;

const ARTICLE_SELECT_GEO = `
  ${ARTICLE_SELECT_BASE},
  key_takeaways,
  faq
`;

export class SupabaseArticleRepository implements ArticleRepository {
  private cache: Promise<Article[]> | undefined;

  constructor(private readonly client: SupabaseClient) {}

  async getAll(): Promise<Article[]> {
    this.cache ??= this.fetchPublished();
    return this.cache;
  }

  async getById(id: string): Promise<Article | null> {
    return (await this.getAll()).find((article) => article.id === id) ?? null;
  }

  async getBySlug(slug: string): Promise<Article | null> {
    return (await this.getAll()).find((article) => article.slug === slug) ?? null;
  }

  async getByCategory(categorySlug: string): Promise<Article[]> {
    return (await this.getAll()).filter(
      (article) => article.category === categorySlug,
    );
  }

  async getByTag(tagSlug: string): Promise<Article[]> {
    return (await this.getAll()).filter((article) =>
      article.tags.includes(tagSlug),
    );
  }

  async getByAuthor(authorSlug: string): Promise<Article[]> {
    return (await this.getAll()).filter(
      (article) => article.author === authorSlug,
    );
  }

  async getFeatured(): Promise<Article | null> {
    const articles = await this.getAll();
    return articles.find((article) => article.featured) ?? articles[0] ?? null;
  }

  private async fetchPublished(): Promise<Article[]> {
    let { data, error } = await this.client
      .from("articles")
      .select(ARTICLE_SELECT_GEO)
      .eq("status", "published")
      .order("published_at", { ascending: true });

    if (error && /key_takeaways|faq/i.test(error.message)) {
      const fallback = await this.client
        .from("articles")
        .select(ARTICLE_SELECT_BASE)
        .eq("status", "published")
        .order("published_at", { ascending: true });
      data = fallback.data as typeof data;
      error = fallback.error;
    }

    if (error) {
      throw new Error(`Gagal membaca artikel dari Supabase: ${error.message}`);
    }

    return ((data ?? []) as ArticleRow[]).map(mapArticleRow);
  }
}
