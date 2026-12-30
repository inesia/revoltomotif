import type { APIRoute } from "astro";
import { absoluteUrl, resolveSiteUrl } from "../lib/seo";

export const GET: APIRoute = ({ site, url }) => {
  const siteUrl = resolveSiteUrl(site, url);
  const sitemap = absoluteUrl("/sitemap.xml", siteUrl);
  const llms = absoluteUrl("/llms.txt", siteUrl);

  const body = [
    "# Revolt Otomotif — Dead Press Society",
    "# Izinkan mesin pencari dan crawler AI/GEO untuk mengindeks konten editorial publik.",
    "",
    "User-agent: *",
    "Allow: /",
    "Disallow: /cms/",
    "",
    "User-agent: Googlebot",
    "Allow: /",
    "Disallow: /cms/",
    "",
    "User-agent: OAI-SearchBot",
    "Allow: /",
    "Disallow: /cms/",
    "",
    "User-agent: ChatGPT-User",
    "Allow: /",
    "Disallow: /cms/",
    "",
    "User-agent: GPTBot",
    "Allow: /",
    "Disallow: /cms/",
    "",
    "User-agent: PerplexityBot",
    "Allow: /",
    "Disallow: /cms/",
    "",
    "User-agent: ClaudeBot",
    "Allow: /",
    "Disallow: /cms/",
    "",
    "User-agent: Applebot-Extended",
    "Allow: /",
    "Disallow: /cms/",
    "",
    `Sitemap: ${sitemap}`,
    `# LLMs context: ${llms}`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
