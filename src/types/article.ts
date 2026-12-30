export type CoverKind = "manga" | "instagram";

export type PublicationStatus = "draft" | "published";

export interface ArticleSeo {
  title: string;
  description: string;
}

export interface ArticleFaqItem {
  question: string;
  answer: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  keyTakeaways?: string[];
  faq?: ArticleFaqItem[];
  category: string;
  author: string;
  coverImage: string;
  coverKind: CoverKind;
  imageAlt: string;
  tags: string[];
  status: PublicationStatus;
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  seo: ArticleSeo;
  legacyNumericId: number;
}

export interface Category {
  slug: string;
  name: string;
  navLabel: string;
}

export interface Author {
  slug: string;
  name: string;
  bio: string;
}

export interface Topic {
  slug: string;
  label: string;
}

export interface ArticleRepository {
  getAll(): Promise<Article[]>;
  getById(id: string): Promise<Article | null>;
  getBySlug(slug: string): Promise<Article | null>;
  getByCategory(categorySlug: string): Promise<Article[]>;
  getByTag(tagSlug: string): Promise<Article[]>;
  getByAuthor(authorSlug: string): Promise<Article[]>;
  getFeatured(): Promise<Article | null>;
}
