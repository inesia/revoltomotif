import type { APIRoute } from "astro";
import { articleService } from "../services/article-service";
import { PAGE_SIZE, pageUrl, sortByNewest } from "../lib/pagination";
import { absoluteUrl, resolveSiteUrl } from "../lib/seo";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

export const GET: APIRoute = async ({ site, url }) => {
  const siteUrl = resolveSiteUrl(site, url);
  const articles = sortByNewest(await articleService.getPublishedArticles());
  const latestDate = articles[0]?.updatedAt ?? articles[0]?.publishedAt;

  const entries: SitemapEntry[] = [
    { loc: absoluteUrl("/", siteUrl), lastmod: latestDate },
    { loc: absoluteUrl("/tentang/", siteUrl) },
    { loc: absoluteUrl("/kontak/", siteUrl) },
    { loc: absoluteUrl("/pedoman-media-siber/", siteUrl) },
    { loc: absoluteUrl("/disclaimer/", siteUrl) },
  ];

  const totalArticlePages = Math.max(1, Math.ceil(articles.length / PAGE_SIZE));
  for (let page = 1; page <= totalArticlePages; page += 1) {
    entries.push({
      loc: absoluteUrl(pageUrl("/artikel/", page), siteUrl),
      lastmod: latestDate,
    });
  }

  for (const article of articles) {
    entries.push({
      loc: absoluteUrl(`/artikel/${article.slug}/`, siteUrl),
      lastmod: article.updatedAt || article.publishedAt,
    });
  }

  for (const category of articleService.getCategories()) {
    const catArticles = await articleService.getArticlesByCategory(category.slug);
    const pages = Math.max(1, Math.ceil(catArticles.length / PAGE_SIZE));
    for (let page = 1; page <= pages; page += 1) {
      entries.push({
        loc: absoluteUrl(pageUrl(`/kategori/${category.slug}/`, page), siteUrl),
        lastmod: latestDate,
      });
    }
  }

  for (const topic of articleService.getTopics()) {
    const topicArticles = await articleService.getArticlesByTopic(topic.slug);
    const pages = Math.max(1, Math.ceil(topicArticles.length / PAGE_SIZE));
    for (let page = 1; page <= pages; page += 1) {
      entries.push({
        loc: absoluteUrl(pageUrl(`/topik/${topic.slug}/`, page), siteUrl),
        lastmod: latestDate,
      });
    }
  }

  for (const author of articleService.getAuthors()) {
    const authorArticles = await articleService.getArticlesByAuthor(author.slug);
    const pages = Math.max(1, Math.ceil(authorArticles.length / PAGE_SIZE));
    for (let page = 1; page <= pages; page += 1) {
      entries.push({
        loc: absoluteUrl(pageUrl(`/penulis/${author.slug}/`, page), siteUrl),
        lastmod: latestDate,
      });
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((entry) =>
      [
        "  <url>",
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "",
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n"),
    ),
    "</urlset>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};
