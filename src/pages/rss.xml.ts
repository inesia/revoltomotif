import type { APIRoute } from "astro";
import { siteConfig } from "../config/site";
import { articleService } from "../services/article-service";
import { sortByNewest } from "../lib/pagination";
import { absoluteUrl, resolveSiteUrl } from "../lib/seo";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc822(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toUTCString();
}

export const GET: APIRoute = async ({ site, url }) => {
  const siteUrl = resolveSiteUrl(site, url);
  const articles = sortByNewest(await articleService.getPublishedArticles());
  const categoryNames = articleService.getCategoryNames();
  const homeUrl = absoluteUrl("/", siteUrl);
  const feedUrl = absoluteUrl("/rss.xml", siteUrl);

  const items = articles.map((article) => {
    const link = absoluteUrl(`/artikel/${article.slug}/`, siteUrl);
    const cat = categoryNames[article.category] ?? article.category;
    return [
      "    <item>",
      `      <title>${escapeXml(article.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <pubDate>${toRfc822(article.publishedAt)}</pubDate>`,
      `      <category>${escapeXml(cat)}</category>`,
      `      <description>${escapeXml(article.seo.description || article.excerpt)}</description>`,
      "    </item>",
    ].join("\n");
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(`${siteConfig.name} — ${siteConfig.tagline}`)}</title>`,
    `    <link>${escapeXml(homeUrl)}</link>`,
    `    <description>${escapeXml(siteConfig.description)}</description>`,
    "    <language>id-ID</language>",
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
};
