import { siteConfig } from "../config/site";
import type { Article, Author } from "../types/article";

export function resolveSiteUrl(site: URL | undefined, fallback: URL): URL {
  return site ?? fallback;
}

export function absoluteUrl(pathname: string, base: URL): string {
  return new URL(pathname, base).href;
}

export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildPublisherGraph(siteUrl: URL): Record<string, unknown>[] {
  const origin = siteUrl.origin;
  const orgId = `${origin}/#organization`;
  const websiteId = `${origin}/#website`;

  return [
    {
      "@type": "NewsMediaOrganization",
      "@id": orgId,
      name: siteConfig.name,
      alternateName: siteConfig.tagline,
      url: `${origin}/`,
      description: siteConfig.description,
      inLanguage: "id-ID",
      sameAs: [siteConfig.instagramUrl, siteConfig.tiktokUrl],
      publishingPrinciples: `${origin}/pedoman-media-siber/`,
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: `${origin}/`,
      name: siteConfig.name,
      alternateName: siteConfig.tagline,
      description: siteConfig.description,
      inLanguage: "id-ID",
      publisher: { "@id": orgId },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${origin}/pencarian/?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

export function buildBreadcrumbNode(
  items: readonly { name: string; url: string }[],
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildCollectionNode(options: {
  name: string;
  description: string;
  url: string;
  articles: readonly Article[];
  siteUrl: URL;
}): Record<string, unknown> {
  const origin = options.siteUrl.origin;
  return {
    "@type": "CollectionPage",
    "@id": `${options.url}#collection`,
    url: options.url,
    name: options.name,
    description: options.description,
    inLanguage: "id-ID",
    isPartOf: { "@id": `${origin}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: options.articles.length,
      itemListElement: options.articles.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/artikel/${article.slug}/`, options.siteUrl),
        name: article.title,
      })),
    },
  };
}

export function buildArticleNodes(options: {
  article: Article;
  categoryName: string;
  author: Author | null;
  topicLabels: readonly string[];
  siteUrl: URL;
}): Record<string, unknown>[] {
  const { article, categoryName, author, topicLabels, siteUrl } = options;
  const origin = siteUrl.origin;
  const pageUrl = absoluteUrl(`/artikel/${article.slug}/`, siteUrl);
  const imageUrl = absoluteUrl(article.coverImage, siteUrl);
  const categoryUrl = absoluteUrl(`/kategori/${article.category}/`, siteUrl);
  const articleBody = article.content
    .map((block) => block.replace(/^##\s+/, ""))
    .join("\n\n");
  const wordCount = articleBody.split(/\s+/).filter(Boolean).length;

  const nodes: Record<string, unknown>[] = [
    {
      "@type": "NewsArticle",
      "@id": `${pageUrl}#article`,
      headline: article.title,
      description: article.seo.description,
      image: [
        {
          "@type": "ImageObject",
          url: imageUrl,
          caption: article.imageAlt,
        },
      ],
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      isPartOf: { "@id": `${origin}/#website` },
      articleSection: categoryName,
      keywords: topicLabels.join(", "),
      about: topicLabels.map((label) => ({
        "@type": "Thing",
        name: label,
      })),
      wordCount,
      articleBody,
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: [
          ".story-head h1",
          ".story-lead",
          ".story-takeaways",
          ".story-body p:first-of-type",
        ],
      },
      author: {
        "@type": "Organization",
        name: author?.name ?? "Redaksi Revolt",
        url: author ? absoluteUrl(`/penulis/${author.slug}/`, siteUrl) : pageUrl,
        ...(author?.bio ? { description: author.bio } : {}),
      },
      publisher: { "@id": `${origin}/#organization` },
    },
    buildBreadcrumbNode([
      { name: "Beranda", url: `${origin}/` },
      { name: categoryName, url: categoryUrl },
      { name: article.title, url: pageUrl },
    ]),
  ];

  if (article.faq?.length) {
    nodes.push({
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: article.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    });
  }

  return nodes;
}
