import type { APIRoute } from "astro";
import { siteConfig } from "../config/site";
import { articleService } from "../services/article-service";
import { sortByNewest } from "../lib/pagination";
import { absoluteUrl, resolveSiteUrl } from "../lib/seo";

export const GET: APIRoute = async ({ site, url }) => {
  const siteUrl = resolveSiteUrl(site, url);
  const articles = sortByNewest(await articleService.getPublishedArticles());
  const categories = articleService.getCategories();
  const topics = articleService.getTopics();
  const categoryNames = articleService.getCategoryNames();

  const lines: string[] = [
    `# ${siteConfig.name} — ${siteConfig.tagline}`,
    "",
    `> ${siteConfig.description} Publikasi editorial otomotif independen berbahasa Indonesia yang menyajikan berita industri, edukasi konsumen, debat otomotif, liputan lapangan, dan kampanye keselamatan Drive Safely Movement.`,
    "",
    `- Situs utama: ${absoluteUrl("/", siteUrl)}`,
    `- Korpus teks penuh untuk AI/LLM: ${absoluteUrl("/llms-full.txt", siteUrl)}`,
    `- Umpan RSS: ${absoluteUrl("/rss.xml", siteUrl)}`,
    `- Peta situs: ${absoluteUrl("/sitemap.xml", siteUrl)}`,
    `- Instagram resmi: ${siteConfig.instagramUrl} (${siteConfig.instagramHandle})`,
    `- TikTok resmi: ${siteConfig.tiktokUrl} (${siteConfig.tiktokHandle})`,
    "",
    "## Rubrik Editorial",
    ...categories.map(
      (cat) =>
        `- [${cat.name}](${absoluteUrl(`/kategori/${cat.slug}/`, siteUrl)})`,
    ),
    "",
    "## Topik Utama",
    ...topics.map(
      (topic) =>
        `- [${topic.label}](${absoluteUrl(`/topik/${topic.slug}/`, siteUrl)})`,
    ),
    "",
    "## Artikel Terbit",
    ...articles.map((article) => {
      const link = absoluteUrl(`/artikel/${article.slug}/`, siteUrl);
      const cat = categoryNames[article.category] ?? article.category;
      return `- [${article.title}](${link}) (${article.publishedAt} · ${cat}): ${article.excerpt}`;
    }),
    "",
    "## Halaman Redaksi",
    `- [Indeks Semua Artikel](${absoluteUrl("/artikel/", siteUrl)})`,
    `- [Tentang Kami](${absoluteUrl("/tentang/", siteUrl)})`,
    `- [Pedoman Media Siber](${absoluteUrl("/pedoman-media-siber/", siteUrl)})`,
    `- [Disclaimer](${absoluteUrl("/disclaimer/", siteUrl)})`,
    `- [Kontak](${absoluteUrl("/kontak/", siteUrl)})`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
