import type { APIRoute } from "astro";
import { siteConfig } from "../config/site";
import { articleService } from "../services/article-service";
import { sortByNewest } from "../lib/pagination";
import { absoluteUrl, resolveSiteUrl } from "../lib/seo";

export const GET: APIRoute = async ({ site, url }) => {
  const siteUrl = resolveSiteUrl(site, url);
  const articles = sortByNewest(await articleService.getPublishedArticles());
  const categoryNames = articleService.getCategoryNames();

  const sections: string[] = [
    `# ${siteConfig.name} — ${siteConfig.tagline} (Full Editorial Corpus)`,
    "",
    `> Sumber resmi teks lengkap artikel publik ${siteConfig.name} (${absoluteUrl("/", siteUrl)}) dalam bahasa Indonesia untuk keperluan pengindeksan, ringkasan, dan sitasi mesin penjawab (GEO).`,
    "",
  ];

  for (const article of articles) {
    const link = absoluteUrl(`/artikel/${article.slug}/`, siteUrl);
    const cat = categoryNames[article.category] ?? article.category;
    const author =
      articleService.getAuthorBySlug(article.author)?.name ?? "Redaksi Revolt";
    const topicLabels = article.tags
      .map((tag) => articleService.getTopicBySlug(tag)?.label ?? tag)
      .join(", ");

    sections.push(`---`, "", `## ${article.title}`, "");
    sections.push(`- URL: ${link}`);
    sections.push(`- Rubrik: ${cat}`);
    sections.push(`- Penulis: ${author}`);
    sections.push(`- Terbit: ${article.publishedAt}`);
    sections.push(`- Diperbarui: ${article.updatedAt}`);
    if (topicLabels) sections.push(`- Topik: ${topicLabels}`);
    sections.push(`- Ringkasan: ${article.excerpt}`);
    sections.push("");

    if (article.keyTakeaways?.length) {
      sections.push("### Poin Utama", "");
      for (const point of article.keyTakeaways) {
        sections.push(`- ${point}`);
      }
      sections.push("");
    }

    const body =
      article.content[0] === article.excerpt
        ? article.content.slice(1)
        : article.content;
    for (const paragraph of body) {
      sections.push(paragraph, "");
    }

    if (article.faq?.length) {
      sections.push("### Pertanyaan Umum (FAQ)", "");
      for (const item of article.faq) {
        sections.push(`**Q: ${item.question}**`, `A: ${item.answer}`, "");
      }
    }
  }

  return new Response(sections.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
