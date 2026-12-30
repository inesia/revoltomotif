import { siteConfig } from "../config/site";
import { getSupabaseConfig } from "../lib/env";
import { createSupabaseServerClient } from "../lib/supabase-client";
import {
  loadLocalCatalog,
  loadSupabaseCatalog,
  type Catalog,
} from "../repositories/catalog";
import { LocalJsonArticleRepository } from "../repositories/local-json-article-repository";
import { SupabaseArticleRepository } from "../repositories/supabase-article-repository";
import type {
  Article,
  ArticleRepository,
  Author,
  Category,
  Topic,
} from "../types/article";

export class ArticleService {
  constructor(
    private readonly repository: ArticleRepository,
    private readonly catalog: Catalog,
  ) {}

  getPublishedArticles(): Promise<Article[]> {
    return this.repository.getAll();
  }

  getArticleBySlug(slug: string): Promise<Article | null> {
    return this.repository.getBySlug(slug);
  }

  getArticleById(id: string): Promise<Article | null> {
    return this.repository.getById(id);
  }

  getArticlesByCategory(categorySlug: string): Promise<Article[]> {
    return this.repository.getByCategory(categorySlug);
  }

  getArticlesByTopic(topicSlug: string): Promise<Article[]> {
    return this.repository.getByTag(topicSlug);
  }

  getArticlesByAuthor(authorSlug: string): Promise<Article[]> {
    return this.repository.getByAuthor(authorSlug);
  }

  async getHomepage() {
    const hp = this.catalog.homepage ?? siteConfig.homepage;
    const featured =
      (await this.repository.getById(hp.featuredId)) ??
      (await this.repository.getFeatured());
    const latest = (await this.resolveIds(hp.latestIds)).filter(
      (article) => article.id !== featured?.id,
    );
    const driveSafely = await this.repository.getById(hp.driveSafelyId);
    const shown = new Set(
      [featured?.id, ...latest.map((article) => article.id)].filter(
        (id): id is string => Boolean(id),
      ),
    );
    const feed = (await this.repository.getAll())
      .filter((article) => !shown.has(article.id))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    return { featured, latest, feed, driveSafely };
  }

  async getRelatedArticles(article: Article, limit = 2): Promise<Article[]> {
    const all = await this.repository.getAll();
    return all.filter((item) => item.id !== article.id).slice(0, limit);
  }

  async searchArticles(query: string): Promise<Article[]> {
    const needle = query.trim().toLowerCase();
    const all = await this.repository.getAll();
    if (!needle) return all;
    return all.filter((article) => this.matches(article, needle));
  }

  getSiteTagline(): string {
    return this.catalog.homepage?.siteTagline ?? siteConfig.tagline;
  }

  getCategories(): Category[] {
    return this.catalog.categories;
  }

  getCategoryBySlug(slug: string): Category | null {
    return (
      this.catalog.categories.find((category) => category.slug === slug) ?? null
    );
  }

  getAuthors(): Author[] {
    return this.catalog.authors;
  }

  getAuthorBySlug(slug: string): Author | null {
    return this.catalog.authors.find((author) => author.slug === slug) ?? null;
  }

  getTopics(): Topic[] {
    return this.catalog.topics;
  }

  getTopicBySlug(slug: string): Topic | null {
    return this.catalog.topics.find((topic) => topic.slug === slug) ?? null;
  }

  getCategoryName(slug: string): string {
    return this.getCategoryBySlug(slug)?.name ?? slug;
  }

  getCategoryNames(): Record<string, string> {
    return Object.fromEntries(
      this.catalog.categories.map((category) => [category.slug, category.name]),
    );
  }

  private async resolveIds(ids: readonly string[]): Promise<Article[]> {
    const resolved = await Promise.all(
      ids.map((id) => this.repository.getById(id)),
    );
    return resolved.filter((article): article is Article => article !== null);
  }

  private matches(article: Article, needle: string): boolean {
    const haystack = [
      article.title,
      article.excerpt,
      article.category,
      this.getCategoryName(article.category),
      ...article.tags,
      ...article.content,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  }
}

async function createArticleService(): Promise<ArticleService> {
  if (!getSupabaseConfig()) {
    return new ArticleService(
      new LocalJsonArticleRepository(),
      loadLocalCatalog(),
    );
  }

  const client = createSupabaseServerClient();
  const catalog = await loadSupabaseCatalog(client);
  return new ArticleService(new SupabaseArticleRepository(client), catalog);
}

export const articleService = await createArticleService();
