import articlesJson from "../data/articles.json";
import { articlesSchema } from "../lib/schema";
import type { Article, ArticleRepository } from "../types/article";

const articles = articlesSchema.parse(articlesJson);

function published(items: Article[]): Article[] {
  return items.filter((article) => article.status === "published");
}

export class LocalJsonArticleRepository implements ArticleRepository {
  async getAll(): Promise<Article[]> {
    return published(articles);
  }

  async getById(id: string): Promise<Article | null> {
    return published(articles).find((article) => article.id === id) ?? null;
  }

  async getBySlug(slug: string): Promise<Article | null> {
    return published(articles).find((article) => article.slug === slug) ?? null;
  }

  async getByCategory(categorySlug: string): Promise<Article[]> {
    return published(articles).filter(
      (article) => article.category === categorySlug,
    );
  }

  async getByTag(tagSlug: string): Promise<Article[]> {
    return published(articles).filter((article) =>
      article.tags.includes(tagSlug),
    );
  }

  async getByAuthor(authorSlug: string): Promise<Article[]> {
    return published(articles).filter(
      (article) => article.author === authorSlug,
    );
  }

  async getFeatured(): Promise<Article | null> {
    return (
      published(articles).find((article) => article.featured) ??
      published(articles)[0] ??
      null
    );
  }
}
