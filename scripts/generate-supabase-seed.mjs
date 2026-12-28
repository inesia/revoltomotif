import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(relativePath) {
  return JSON.parse(readFileSync(join(root, relativePath), "utf8"));
}

function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlJson(value) {
  return `${sqlString(JSON.stringify(value))}::jsonb`;
}

const authors = readJson("src/data/authors.json");
const categories = readJson("src/data/categories.json");
const topics = readJson("src/data/topics.json");
const articles = readJson("src/data/articles.json");

const lines = [
  "-- Seed naskah contoh Revolt Otomotif. Aman dijalankan ulang.",
  "begin;",
  "",
];

for (const author of authors) {
  lines.push(
    `insert into public.authors (slug, name, bio) values (${sqlString(author.slug)}, ${sqlString(author.name)}, ${sqlString(author.bio)})`,
    "on conflict (slug) do update set name = excluded.name, bio = excluded.bio;",
  );
}

lines.push("");

categories.forEach((category, index) => {
  lines.push(
    `insert into public.categories (slug, name, nav_label, sort_order) values (${sqlString(category.slug)}, ${sqlString(category.name)}, ${sqlString(category.navLabel)}, ${index})`,
    "on conflict (slug) do update set name = excluded.name, nav_label = excluded.nav_label, sort_order = excluded.sort_order;",
  );
});

lines.push("");

topics.forEach((topic, index) => {
  lines.push(
    `insert into public.topics (slug, label, sort_order) values (${sqlString(topic.slug)}, ${sqlString(topic.label)}, ${index})`,
    "on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;",
  );
});

lines.push("");

for (const article of articles) {
  lines.push(
    "insert into public.articles (",
    "  id, slug, title, excerpt, content, category_slug, author_slug,",
    "  cover_image, cover_kind, image_alt, status, featured,",
    "  published_at, updated_at, seo_title, seo_description, legacy_numeric_id",
    ") values (",
    `  ${sqlString(article.id)}, ${sqlString(article.slug)}, ${sqlString(article.title)}, ${sqlString(article.excerpt)},`,
    `  ${sqlJson(article.content)}, ${sqlString(article.category)}, ${sqlString(article.author)},`,
    `  ${sqlString(article.coverImage)}, ${sqlString(article.coverKind)}, ${sqlString(article.imageAlt)},`,
    `  ${sqlString(article.status)}, ${article.featured}, ${sqlString(article.publishedAt)}, ${sqlString(article.updatedAt)},`,
    `  ${sqlString(article.seo.title)}, ${sqlString(article.seo.description)}, ${article.legacyNumericId}`,
    ")",
    "on conflict (id) do update set",
    "  slug = excluded.slug,",
    "  title = excluded.title,",
    "  excerpt = excluded.excerpt,",
    "  content = excluded.content,",
    "  category_slug = excluded.category_slug,",
    "  author_slug = excluded.author_slug,",
    "  cover_image = excluded.cover_image,",
    "  cover_kind = excluded.cover_kind,",
    "  image_alt = excluded.image_alt,",
    "  status = excluded.status,",
    "  featured = excluded.featured,",
    "  published_at = excluded.published_at,",
    "  updated_at = excluded.updated_at,",
    "  seo_title = excluded.seo_title,",
    "  seo_description = excluded.seo_description,",
    "  legacy_numeric_id = excluded.legacy_numeric_id;",
    `delete from public.article_tags where article_id = ${sqlString(article.id)};`,
  );

  article.tags.forEach((tag, index) => {
    lines.push(
      `insert into public.article_tags (article_id, topic_slug, position) values (${sqlString(article.id)}, ${sqlString(tag)}, ${index});`,
    );
  });

  lines.push("");
}

lines.push("commit;", "");

writeFileSync(join(root, "supabase/seed.sql"), lines.join("\n"));
console.log("Wrote supabase/seed.sql");
