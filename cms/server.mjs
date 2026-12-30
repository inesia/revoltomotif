import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cmsDir = join(root, "cms");
const dataDir = join(root, "src", "data");
const publicDir = join(root, "public");

const files = {
  articles: join(dataDir, "articles.json"),
  categories: join(dataDir, "categories.json"),
  authors: join(dataDir, "authors.json"),
  topics: join(dataDir, "topics.json"),
  homepage: join(dataDir, "homepage.json"),
};

const supabaseUmdPath = join(
  root,
  "node_modules",
  "@supabase",
  "supabase-js",
  "dist",
  "umd",
  "supabase.js",
);

const editorBundlePath = join(cmsDir, "vendor", "editor.js");

function readEnvFile() {
  const envPath = join(root, ".env");
  const values = {};
  if (!existsSync(envPath)) return values;
  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    values[key] = val;
  }
  return values;
}

function getSupabasePublicConfig() {
  const envFile = readEnvFile();
  const url = (process.env.SUPABASE_URL || envFile.SUPABASE_URL || "").trim();
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    envFile.SUPABASE_ANON_KEY ||
    ""
  ).trim();
  if (!url || !anonKey) {
    return { mode: "local", supabaseUrl: null, supabaseAnonKey: null };
  }
  return { mode: "supabase", supabaseUrl: url, supabaseAnonKey: anonKey };
}

const uploadFolders = {
  ig: "/assets/ig/",
  assets: "/assets/",
};

const imageTypes = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
};

const MAX_BODY_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const articleInput = z.object({
  id: z.string().regex(slugPattern).optional(),
  slug: z.string().regex(slugPattern, "Slug hanya huruf kecil, angka, dan tanda hubung."),
  title: z.string().trim().min(1, "Judul wajib diisi."),
  excerpt: z.string().trim().min(1, "Ringkasan wajib diisi."),
  content: z.array(z.string().trim().min(1)).min(1, "Isi naskah minimal satu paragraf."),
  keyTakeaways: z.array(z.string().trim().min(1)).optional(),
  faq: z
    .array(
      z.object({
        question: z.string().trim().min(1),
        answer: z.string().trim().min(1),
      }),
    )
    .optional(),
  category: z.string().min(1),
  author: z.string().min(1),
  coverImage: z.string().startsWith("/assets/", "Sampul harus dari folder /assets/."),
  coverKind: z.enum(["manga", "instagram"]),
  imageAlt: z.string().trim().min(1, "Teks alternatif gambar wajib diisi."),
  tags: z.array(z.string().regex(slugPattern)),
  status: z.enum(["draft", "published"]),
  featured: z.boolean(),
  publishedAt: z.string().regex(datePattern, "Tanggal terbit harus YYYY-MM-DD."),
  seo: z.object({
    title: z.string().trim().min(1, "Judul SEO wajib diisi."),
    description: z.string().trim().min(1, "Deskripsi SEO wajib diisi."),
  }),
});

const homepageInput = z.object({
  featuredId: z.string().min(1),
  latestIds: z.array(z.string().min(1)).max(8),
  driveSafelyId: z.string().min(1),
  siteTagline: z.string().trim().min(1).optional(),
});

const categoryInput = z.object({
  name: z.string().trim().min(1, "Nama rubrik wajib diisi."),
  navLabel: z.string().trim().min(1, "Label menu wajib diisi."),
});

const topicInput = z.object({
  label: z.string().trim().min(1, "Nama topik wajib diisi."),
});

const uploadInput = z.object({
  filename: z.string().min(1),
  folder: z.enum(["ig", "assets"]),
  data: z.string().min(1),
});

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, value) {
  const temp = `${path}.tmp`;
  writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(temp, path);
}

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function today() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function listImages() {
  const result = [];
  for (const folder of Object.values(uploadFolders)) {
    const dir = join(publicDir, folder);
    if (!existsSync(dir)) continue;
    for (const name of readdirSafe(dir)) {
      if (imageTypes[extname(name).toLowerCase()]) result.push(`${folder}${name}`);
    }
  }
  return result.sort();
}

function readdirSafe(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

function publicFileExists(publicPath) {
  const target = resolve(publicDir, `.${publicPath}`);
  return target.startsWith(publicDir) && existsSync(target);
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, "Berkas terlalu besar."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new HttpError(400, "Data tidak valid."));
      }
    });
    req.on("error", reject);
  });
}

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? "Data tidak valid.");
  }
  return result.data;
}

function assertSameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host || new URL(origin).host !== host) {
    throw new HttpError(403, "Permintaan ditolak.");
  }
}

function getState() {
  return {
    articles: readJson(files.articles),
    categories: readJson(files.categories),
    authors: readJson(files.authors),
    topics: readJson(files.topics),
    homepage: readJson(files.homepage),
    images: listImages(),
    today: today(),
  };
}

function saveArticle(input, existingId) {
  const articles = readJson(files.articles);
  const categories = readJson(files.categories);
  const authors = readJson(files.authors);

  if (!categories.some((category) => category.slug === input.category)) {
    throw new HttpError(400, "Rubrik tidak dikenal.");
  }
  if (!authors.some((author) => author.slug === input.author)) {
    throw new HttpError(400, "Penulis tidak dikenal.");
  }
  if (!publicFileExists(input.coverImage)) {
    throw new HttpError(400, "Berkas sampul tidak ditemukan.");
  }

  const index = existingId
    ? articles.findIndex((article) => article.id === existingId)
    : -1;
  if (existingId && index === -1) {
    throw new HttpError(404, "Artikel tidak ditemukan.");
  }

  const id = existingId ?? input.slug;
  if (!existingId && articles.some((article) => article.id === id)) {
    throw new HttpError(409, "ID artikel sudah dipakai. Ganti slug.");
  }
  if (articles.some((article) => article.slug === input.slug && article.id !== id)) {
    throw new HttpError(409, "Slug sudah dipakai artikel lain.");
  }

  const previous = index >= 0 ? articles[index] : undefined;
  const legacyNumericId =
    previous?.legacyNumericId ??
    articles.reduce((max, article) => Math.max(max, article.legacyNumericId), -1) + 1;

  const article = {
    id,
    slug: input.slug,
    title: input.title,
    excerpt: input.excerpt,
    content: input.content,
    ...(input.keyTakeaways?.length ? { keyTakeaways: input.keyTakeaways } : {}),
    ...(input.faq?.length ? { faq: input.faq } : {}),
    category: input.category,
    author: input.author,
    coverImage: input.coverImage,
    coverKind: input.coverKind,
    imageAlt: input.imageAlt,
    tags: [...new Set(input.tags)],
    status: input.status,
    featured: input.featured,
    publishedAt: input.publishedAt,
    updatedAt: today() < input.publishedAt ? input.publishedAt : today(),
    seo: input.seo,
    legacyNumericId,
  };

  if (index >= 0) articles[index] = article;
  else articles.push(article);

  if (article.featured) {
    for (const other of articles) {
      if (other.id !== article.id) other.featured = false;
    }
  }

  writeJson(files.articles, articles);
  return article;
}

function deleteArticle(id) {
  const articles = readJson(files.articles);
  const next = articles.filter((article) => article.id !== id);
  if (next.length === articles.length) {
    throw new HttpError(404, "Artikel tidak ditemukan.");
  }
  if (next.length === 0) {
    throw new HttpError(400, "Minimal harus ada satu artikel.");
  }

  const homepage = readJson(files.homepage);
  const fallback = next.find((article) => article.status === "published")?.id ?? next[0].id;
  writeJson(files.homepage, {
    featuredId: homepage.featuredId === id ? fallback : homepage.featuredId,
    latestIds: homepage.latestIds.filter((item) => item !== id),
    driveSafelyId: homepage.driveSafelyId === id ? fallback : homepage.driveSafelyId,
  });
  writeJson(files.articles, next);
}

function saveHomepage(input) {
  const ids = new Set(readJson(files.articles).map((article) => article.id));
  for (const id of [input.featuredId, input.driveSafelyId, ...input.latestIds]) {
    if (!ids.has(id)) throw new HttpError(400, `Artikel "${id}" tidak ditemukan.`);
  }
  const homepage = {
    featuredId: input.featuredId,
    latestIds: [...new Set(input.latestIds)].filter((id) => id !== input.featuredId),
    driveSafelyId: input.driveSafelyId,
    ...(input.siteTagline ? { siteTagline: input.siteTagline } : {}),
  };
  writeJson(files.homepage, homepage);
  return homepage;
}

function addCategory(input) {
  const categories = readJson(files.categories);
  const slug = slugify(input.name);
  if (!slug) throw new HttpError(400, "Nama rubrik tidak valid.");
  if (categories.some((c) => c.slug === slug)) throw new HttpError(409, "Rubrik sudah ada.");
  const category = { slug, name: input.name, navLabel: input.navLabel };
  categories.push(category);
  writeJson(files.categories, categories);
  return category;
}

function updateCategory(slug, input) {
  const categories = readJson(files.categories);
  const index = categories.findIndex((c) => c.slug === slug);
  if (index === -1) throw new HttpError(404, "Rubrik tidak ditemukan.");
  categories[index] = { ...categories[index], name: input.name, navLabel: input.navLabel };
  writeJson(files.categories, categories);
  return categories[index];
}

function deleteCategory(slug) {
  const categories = readJson(files.categories);
  const next = categories.filter((c) => c.slug !== slug);
  if (next.length === categories.length) throw new HttpError(404, "Rubrik tidak ditemukan.");
  if (readJson(files.articles).some((article) => article.category === slug)) {
    throw new HttpError(409, "Rubrik masih dipakai artikel.");
  }
  writeJson(files.categories, next);
}

function addTopic(input) {
  const topics = readJson(files.topics);
  const slug = slugify(input.label);
  if (!slug) throw new HttpError(400, "Nama topik tidak valid.");
  if (topics.some((topic) => topic.slug === slug)) {
    throw new HttpError(409, "Topik sudah ada.");
  }
  const topic = { slug, label: input.label };
  topics.push(topic);
  writeJson(files.topics, topics);
  return topic;
}

function deleteTopic(slug) {
  const topics = readJson(files.topics);
  const next = topics.filter((topic) => topic.slug !== slug);
  if (next.length === topics.length) throw new HttpError(404, "Topik tidak ditemukan.");
  if (readJson(files.articles).some((article) => article.tags.includes(slug))) {
    throw new HttpError(409, "Topik masih dipakai artikel.");
  }
  writeJson(files.topics, next);
}

function saveUpload(input) {
  const ext = extname(input.filename).toLowerCase();
  if (!imageTypes[ext]) {
    throw new HttpError(400, "Format gambar harus WEBP, PNG, JPG, atau AVIF.");
  }

  const base64 = input.data.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(base64, "base64");
  if (buffer.length === 0) throw new HttpError(400, "Berkas kosong.");
  if (buffer.length > MAX_IMAGE_BYTES) throw new HttpError(413, "Gambar maksimal 5 MB.");

  const stem = slugify(basename(input.filename, extname(input.filename))) || "sampul";
  const folder = uploadFolders[input.folder];
  let name = `${stem}${ext}`;
  let counter = 2;
  while (existsSync(join(publicDir, folder, name))) {
    name = `${stem}-${counter}${ext}`;
    counter += 1;
  }

  writeFileSync(join(publicDir, folder, name), buffer);
  return { path: `${folder}${name}` };
}

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(value));
}

function sendFile(res, path, type) {
  res.statusCode = 200;
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", "no-store");
  if (type.startsWith("text/html")) {
    const version = (name) => Math.floor(statSync(join(cmsDir, name)).mtimeMs);
    const html = readFileSync(path, "utf8")
      .replace('"./app.js"', `"./app.js?v=${version("app.js")}"`)
      .replace('"./style.css"', `"./style.css?v=${version("style.css")}"`);
    res.end(html);
    return;
  }
  res.end(readFileSync(path));
}

const uiFiles = {
  "/": [join(cmsDir, "index.html"), "text/html; charset=utf-8"],
  "/app.js": [join(cmsDir, "app.js"), "text/javascript; charset=utf-8"],
  "/style.css": [join(cmsDir, "style.css"), "text/css; charset=utf-8"],
  "/vendor/supabase.js": [supabaseUmdPath, "text/javascript; charset=utf-8"],
  "/vendor/editor.js": [editorBundlePath, "text/javascript; charset=utf-8"],
};

async function handleApi(req, res, pathname) {
  const method = req.method ?? "GET";
  if (method !== "GET") assertSameOrigin(req);

  if (pathname === "/api/config" && method === "GET") {
    return sendJson(res, 200, getSupabasePublicConfig());
  }

  if (pathname === "/api/images" && method === "GET") {
    return sendJson(res, 200, { images: listImages(), today: today() });
  }

  if (pathname === "/api/state" && method === "GET") {
    return sendJson(res, 200, getState());
  }

  if (pathname === "/api/articles" && method === "POST") {
    const input = parse(articleInput, await readBody(req));
    return sendJson(res, 201, { article: saveArticle(input), state: getState() });
  }

  const articleMatch = pathname.match(/^\/api\/articles\/([a-z0-9-]+)$/);
  if (articleMatch && method === "PUT") {
    const input = parse(articleInput, await readBody(req));
    return sendJson(res, 200, {
      article: saveArticle(input, articleMatch[1]),
      state: getState(),
    });
  }
  if (articleMatch && method === "DELETE") {
    deleteArticle(articleMatch[1]);
    return sendJson(res, 200, { state: getState() });
  }

  if (pathname === "/api/homepage" && method === "PUT") {
    saveHomepage(parse(homepageInput, await readBody(req)));
    return sendJson(res, 200, { state: getState() });
  }

  if (pathname === "/api/categories" && method === "POST") {
    const category = addCategory(parse(categoryInput, await readBody(req)));
    return sendJson(res, 201, { category, state: getState() });
  }
  const catMatch = pathname.match(/^\/api\/categories\/([a-z0-9-]+)$/);
  if (catMatch && method === "PUT") {
    const category = updateCategory(catMatch[1], parse(categoryInput, await readBody(req)));
    return sendJson(res, 200, { category, state: getState() });
  }
  if (catMatch && method === "DELETE") {
    deleteCategory(catMatch[1]);
    return sendJson(res, 200, { state: getState() });
  }

  if (pathname === "/api/topics" && method === "POST") {
    const topic = addTopic(parse(topicInput, await readBody(req)));
    return sendJson(res, 201, { topic, state: getState() });
  }

  const topicMatch = pathname.match(/^\/api\/topics\/([a-z0-9-]+)$/);
  if (topicMatch && method === "DELETE") {
    deleteTopic(topicMatch[1]);
    return sendJson(res, 200, { state: getState() });
  }

  if (pathname === "/api/upload" && method === "POST") {
    const result = saveUpload(parse(uploadInput, await readBody(req)));
    return sendJson(res, 201, { ...result, state: getState() });
  }

  throw new HttpError(404, "Alamat tidak ditemukan.");
}

export function revoltCms() {
  return {
    name: "revolt-cms",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/cms", async (req, res, next) => {
        const pathname = new URL(req.url ?? "/", "http://localhost").pathname;

        if (pathname === "/config.json" && req.method === "GET") {
          sendJson(res, 200, getSupabasePublicConfig());
          return;
        }
        if (pathname === "/images.json" && req.method === "GET") {
          sendJson(res, 200, { images: listImages(), today: today() });
          return;
        }

        const ui = uiFiles[pathname];
        if (ui && req.method === "GET") {
          sendFile(res, ui[0], ui[1]);
          return;
        }

        if (!pathname.startsWith("/api/")) {
          next();
          return;
        }

        try {
          await handleApi(req, res, pathname.replace(/\/$/, ""));
        } catch (error) {
          const status = error instanceof HttpError ? error.status : 500;
          const message =
            error instanceof HttpError ? error.message : "Terjadi kesalahan di server CMS.";
          if (!(error instanceof HttpError)) server.config.logger.error(String(error));
          sendJson(res, status, { error: message });
        }
      });
    },
  };
}

export function revoltCmsBuild() {
  return {
    name: "revolt-cms-build",
    hooks: {
      "astro:build:done": ({ dir }) => {
        const outCms = join(fileURLToPath(dir), "cms");
        mkdirSync(join(outCms, "vendor"), { recursive: true });

        const version = (name) => Math.floor(statSync(join(cmsDir, name)).mtimeMs);
        const html = readFileSync(join(cmsDir, "index.html"), "utf8")
          .replace('"./app.js"', `"./app.js?v=${version("app.js")}"`)
          .replace('"./style.css"', `"./style.css?v=${version("style.css")}"`);

        writeFileSync(join(outCms, "index.html"), html);
        copyFileSync(join(cmsDir, "app.js"), join(outCms, "app.js"));
        copyFileSync(join(cmsDir, "style.css"), join(outCms, "style.css"));
        copyFileSync(supabaseUmdPath, join(outCms, "vendor", "supabase.js"));
        if (existsSync(editorBundlePath)) {
          copyFileSync(editorBundlePath, join(outCms, "vendor", "editor.js"));
        }
        writeFileSync(
          join(outCms, "config.json"),
          `${JSON.stringify(getSupabasePublicConfig(), null, 2)}\n`,
        );
        writeFileSync(
          join(outCms, "images.json"),
          `${JSON.stringify({ images: listImages() }, null, 2)}\n`,
        );
      },
    },
  };
}
