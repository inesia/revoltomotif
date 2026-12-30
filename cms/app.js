const SEO_TITLE = { min: 30, max: 60 };
const SEO_DESC = { min: 120, max: 160 };
const SITE_URL = "revoltotomotif.com";

let state = null;
let currentId = null;
let savedSnapshot = "";
let homepageDraft = null;
let cmsMode = "local";
let supabaseClient = null;
let localAssets = [];

const $ = (selector) => document.querySelector(selector);
const form = $("#article-form");
const field = (name) => form.elements.namedItem(name);

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "text") node.textContent = value;
    else if (key === "className") node.className = value;
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) node.append(child);
  return node;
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

let toastTimer;
function toast(message, isError = false) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.toggle("is-error", isError);
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (node.hidden = true), isError ? 6000 : 3000);
}

function todayLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function mapArticleRow(row) {
  const tags = [...(row.article_tags ?? [])]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((item) => item.topic_slug);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: Array.isArray(row.content) ? row.content : [],
    keyTakeaways: Array.isArray(row.key_takeaways) ? row.key_takeaways : [],
    faq: Array.isArray(row.faq) ? row.faq : [],
    category: row.category_slug,
    author: row.author_slug,
    coverImage: row.cover_image,
    coverKind: row.cover_kind,
    imageAlt: row.image_alt,
    tags,
    status: row.status,
    featured: Boolean(row.featured),
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    seo: {
      title: row.seo_title,
      description: row.seo_description,
    },
    legacyNumericId: row.legacy_numeric_id ?? null,
  };
}

async function fetchSupabaseState() {
  const [articlesRes, categoriesRes, authorsRes, topicsRes, homepageRes, storageRes] =
    await Promise.all([
      supabaseClient
        .from("articles")
        .select(
          "id, slug, title, excerpt, content, key_takeaways, faq, category_slug, author_slug, cover_image, cover_kind, image_alt, status, featured, published_at, updated_at, seo_title, seo_description, legacy_numeric_id, article_tags ( topic_slug, position )",
        )
        .order("published_at", { ascending: false }),
      supabaseClient
        .from("categories")
        .select("slug, name, nav_label, sort_order")
        .order("sort_order", { ascending: true }),
      supabaseClient.from("authors").select("slug, name, bio").order("slug"),
      supabaseClient
        .from("topics")
        .select("slug, label, sort_order")
        .order("sort_order", { ascending: true }),
      supabaseClient
        .from("homepage_settings")
        .select("featured_id, latest_ids, drive_safely_id")
        .eq("id", "default")
        .maybeSingle(),
      supabaseClient.storage.from("covers").list("", { limit: 200 }),
    ]);

  if (articlesRes.error) throw new Error(articlesRes.error.message);
  if (categoriesRes.error) throw new Error(categoriesRes.error.message);
  if (authorsRes.error) throw new Error(authorsRes.error.message);
  if (topicsRes.error) throw new Error(topicsRes.error.message);
  if (homepageRes.error) throw new Error(homepageRes.error.message);

  const articles = (articlesRes.data ?? []).map(mapArticleRow);
  const storedImages = (storageRes.data ?? [])
    .filter((item) => item && item.name && !item.name.endsWith("/"))
    .map(
      (item) =>
        supabaseClient.storage.from("covers").getPublicUrl(item.name).data
          .publicUrl,
    );

  const hp = homepageRes.data;
  const fallbackId = articles.find((a) => a.featured)?.id ?? articles[0]?.id ?? "";

  return {
    articles,
    categories: (categoriesRes.data ?? []).map((row) => ({
      slug: row.slug,
      name: row.name,
      navLabel: row.nav_label,
    })),
    authors: (authorsRes.data ?? []).map((row) => ({
      slug: row.slug,
      name: row.name,
      bio: row.bio,
    })),
    topics: (topicsRes.data ?? []).map((row) => ({
      slug: row.slug,
      label: row.label,
    })),
    homepage: {
      featuredId: hp?.featured_id ?? fallbackId,
      latestIds: Array.isArray(hp?.latest_ids) ? hp.latest_ids : [],
      driveSafelyId: hp?.drive_safely_id ?? fallbackId,
    },
    images: [...new Set([...storedImages, ...localAssets])],
    today: todayLocal(),
  };
}

async function supabaseApi(path, options = {}) {
  const method = options.method ?? "GET";
  const body = options.body;

  if (path === "/state" && method === "GET") {
    state = await fetchSupabaseState();
    return state;
  }

  if (path === "/articles" && method === "POST") {
    const id = body.slug;
    const now = todayLocal();
    const { error } = await supabaseClient.from("articles").insert({
      id,
      slug: body.slug,
      title: body.title,
      excerpt: body.excerpt,
      content: body.content,
      key_takeaways: body.keyTakeaways ?? [],
      faq: body.faq ?? [],
      category_slug: body.category,
      author_slug: body.author,
      cover_image: body.coverImage,
      cover_kind: body.coverKind,
      image_alt: body.imageAlt,
      status: body.status,
      featured: body.featured,
      published_at: body.publishedAt,
      updated_at: now,
      seo_title: body.seo.title,
      seo_description: body.seo.description,
    });
    if (error) throw new Error(error.message);

    if (body.tags.length > 0) {
      const { error: tagError } = await supabaseClient.from("article_tags").insert(
        body.tags.map((topicSlug, position) => ({
          article_id: id,
          topic_slug: topicSlug,
          position,
        })),
      );
      if (tagError) throw new Error(tagError.message);
    }

    state = await fetchSupabaseState();
    return { article: state.articles.find((item) => item.id === id), state };
  }

  const articleMatch = path.match(/^\/articles\/([a-z0-9-]+)$/);
  if (articleMatch && method === "PUT") {
    const id = articleMatch[1];
    const now = todayLocal();
    const { error } = await supabaseClient
      .from("articles")
      .update({
        slug: body.slug,
        title: body.title,
        excerpt: body.excerpt,
        content: body.content,
        key_takeaways: body.keyTakeaways ?? [],
        faq: body.faq ?? [],
        category_slug: body.category,
        author_slug: body.author,
        cover_image: body.coverImage,
        cover_kind: body.coverKind,
        image_alt: body.imageAlt,
        status: body.status,
        featured: body.featured,
        published_at: body.publishedAt,
        updated_at: now,
        seo_title: body.seo.title,
        seo_description: body.seo.description,
      })
      .eq("id", id);
    if (error) throw new Error(error.message);

    const { error: delTagErr } = await supabaseClient
      .from("article_tags")
      .delete()
      .eq("article_id", id);
    if (delTagErr) throw new Error(delTagErr.message);

    if (body.tags.length > 0) {
      const { error: insTagErr } = await supabaseClient.from("article_tags").insert(
        body.tags.map((topicSlug, position) => ({
          article_id: id,
          topic_slug: topicSlug,
          position,
        })),
      );
      if (insTagErr) throw new Error(insTagErr.message);
    }

    state = await fetchSupabaseState();
    return { article: state.articles.find((item) => item.id === id), state };
  }

  if (articleMatch && method === "DELETE") {
    const id = articleMatch[1];
    const { error } = await supabaseClient.from("articles").delete().eq("id", id);
    if (error) throw new Error(error.message);
    state = await fetchSupabaseState();
    return { state };
  }

  if (path === "/homepage" && method === "PUT") {
    const { error } = await supabaseClient.from("homepage_settings").upsert({
      id: "default",
      featured_id: body.featuredId || null,
      latest_ids: body.latestIds ?? [],
      drive_safely_id: body.driveSafelyId || null,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    state = await fetchSupabaseState();
    return { state };
  }

  if (path === "/topics" && method === "POST") {
    const slug = slugify(body.label);
    if (!slug) throw new Error("Nama topik tidak valid.");
    const nextOrder = state.topics.length;
    const { error } = await supabaseClient.from("topics").insert({
      slug,
      label: body.label.trim(),
      sort_order: nextOrder,
    });
    if (error) throw new Error(error.message);
    state = await fetchSupabaseState();
    return { topic: state.topics.find((item) => item.slug === slug), state };
  }

  const topicMatch = path.match(/^\/topics\/([a-z0-9-]+)$/);
  if (topicMatch && method === "DELETE") {
    const slug = topicMatch[1];
    if (state.articles.some((article) => article.tags.includes(slug))) {
      throw new Error("Topik masih dipakai artikel.");
    }
    const { error } = await supabaseClient.from("topics").delete().eq("slug", slug);
    if (error) throw new Error(error.message);
    state = await fetchSupabaseState();
    return { state };
  }

  if (path === "/upload" && method === "POST") {
    const ext = body.filename.includes(".")
      ? body.filename.slice(body.filename.lastIndexOf(".")).toLowerCase()
      : ".webp";
    const stem =
      slugify(body.filename.replace(/\.[^.]+$/, "")) || "sampul";
    const objectName = `${Date.now()}-${stem}${ext}`;
    const base64 = body.data.replace(/^data:[^;]+;base64,/, "");
    const mimeMatch = body.data.match(/^data:([^;]+);base64,/);
    const contentType = mimeMatch ? mimeMatch[1] : "image/webp";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);

    const { error } = await supabaseClient.storage
      .from("covers")
      .upload(objectName, bytes, { contentType, upsert: true });
    if (error) throw new Error(error.message);

    const publicUrl = supabaseClient.storage
      .from("covers")
      .getPublicUrl(objectName).data.publicUrl;
    state = await fetchSupabaseState();
    return { path: publicUrl, state };
  }

  throw new Error(`Operasi tidak didukung: ${method} ${path}`);
}

async function api(path, options = {}) {
  if (cmsMode === "supabase") {
    return supabaseApi(path, options);
  }
  const response = await fetch(`/cms/api${path}/`, {
    ...options,
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `Gagal (${response.status}).`);
  if (data.state) state = data.state;
  return data;
}

function categoryName(slug) {
  return state.categories.find((category) => category.slug === slug)?.name ?? slug;
}

function articleLabel(article) {
  const status = article.status === "published" ? "" : " (draf)";
  return `${article.title}${status}`;
}

/* ---------- Tabs ---------- */

function showTab(name) {
  if (name !== "articles" && !confirmDiscard()) return;
  for (const button of document.querySelectorAll("[data-tab]")) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === name));
  }
  for (const panel of document.querySelectorAll(".panel")) {
    panel.hidden = panel.id !== `panel-${name}`;
  }
  if (name === "articles") renderTagOptions(readForm().tags);
  if (name === "homepage") renderHomepage();
  if (name === "topics") renderTopics();
}

for (const button of document.querySelectorAll("[data-tab]")) {
  button.addEventListener("click", () => showTab(button.dataset.tab));
}

/* ---------- Article list ---------- */

function renderArticleList() {
  const query = $("#article-search").value.trim().toLowerCase();
  const status = $("#status-filter").value;
  const list = $("#article-list");
  const items = [...state.articles]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter(
      (article) =>
        (status === "all" || article.status === status) &&
        (!query ||
          article.title.toLowerCase().includes(query) ||
          article.slug.includes(query)),
    );

  const published = state.articles.filter((article) => article.status === "published").length;
  $("#article-count").textContent =
    `${state.articles.length} artikel · ${published} terbit · ${state.articles.length - published} draf`;

  list.replaceChildren(
    ...items.map((article) => {
      const button = el("button", { type: "button" }, [
        el("span", { className: "item-title", text: article.title }),
        el("span", { className: "item-meta" }, [
          el("span", {
            className: `badge badge-${article.status}`,
            text: article.status === "published" ? "Terbit" : "Draf",
          }),
          `${article.publishedAt} · ${categoryName(article.category)}`,
        ]),
      ]);
      button.setAttribute("aria-current", String(article.id === currentId));
      button.addEventListener("click", () => {
        if (article.id !== currentId && confirmDiscard()) loadArticle(article.id);
      });
      return el("li", {}, [button]);
    }),
  );

  if (items.length === 0) {
    list.replaceChildren(el("li", { className: "item-meta", text: "Tidak ada artikel yang cocok." }));
  }
}

$("#article-search").addEventListener("input", renderArticleList);
$("#status-filter").addEventListener("change", renderArticleList);

/* ---------- Editor ---------- */

function fillSelect(select, options, value) {
  select.replaceChildren(
    ...options.map(([optionValue, label]) => el("option", { value: optionValue, text: label })),
  );
  if (value !== undefined) select.value = value;
}

function renderTagOptions(selected) {
  const container = $("#tag-options");
  container.replaceChildren(
    ...state.topics.map((topic) =>
      el("label", {}, [
        el("input", {
          type: "checkbox",
          name: "tags",
          value: topic.slug,
          checked: selected.includes(topic.slug),
        }),
        topic.label,
      ]),
    ),
  );
  if (state.topics.length === 0) {
    container.append(el("small", { text: "Belum ada topik. Tambahkan di tab Topik." }));
  }
}

function emptyArticle() {
  return {
    slug: "",
    title: "",
    excerpt: "",
    content: [],
    keyTakeaways: [],
    faq: [],
    category: state.categories[0]?.slug ?? "",
    author: state.authors[0]?.slug ?? "",
    coverImage: state.images[0] ?? "",
    coverKind: "instagram",
    imageAlt: "",
    tags: [],
    status: "draft",
    featured: false,
    publishedAt: state.today,
    seo: { title: "", description: "" },
  };
}

function bodyParagraphs(article) {
  return article.content[0] === article.excerpt ? article.content.slice(1) : article.content;
}

function renderFaqEditor(items = []) {
  const container = $("#faq-editor");
  container.replaceChildren();
  const list = items.length ? items : [];
  for (const item of list) {
    container.append(createFaqRow(item.question ?? "", item.answer ?? ""));
  }
}

function createFaqRow(question = "", answer = "") {
  const removeBtn = el("button", {
    type: "button",
    className: "btn btn-small btn-danger",
    text: "Hapus",
  });
  const qInput = el("input", {
    type: "text",
    name: "faqQuestion",
    placeholder: "Pertanyaan (mis. Apakah suku cadang masih mudah didapat?)",
    value: question,
  });
  const aInput = el("textarea", {
    name: "faqAnswer",
    rows: 2,
    placeholder: "Jawaban singkat, faktual, dan langsung ke inti.",
    value: answer,
  });
  const row = el("div", { className: "faq-row" }, [
    el("div", { className: "faq-row-head" }, [
      el("span", { text: "Item FAQ" }),
      removeBtn,
    ]),
    qInput,
    aInput,
  ]);
  removeBtn.addEventListener("click", () => {
    row.remove();
    updateDerived();
  });
  return row;
}

$("#faq-add").addEventListener("click", () => {
  const row = createFaqRow();
  $("#faq-editor").append(row);
  row.querySelector("input")?.focus();
  updateDerived();
});

function readKeyTakeaways() {
  return field("keyTakeaways")
    .value.split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function readFaq() {
  const rows = [...document.querySelectorAll("#faq-editor .faq-row")];
  return rows
    .map((row) => ({
      question: row.querySelector('[name="faqQuestion"]')?.value.trim() ?? "",
      answer: row.querySelector('[name="faqAnswer"]')?.value.trim() ?? "",
    }))
    .filter((item) => item.question && item.answer);
}

function loadArticle(id) {
  const article = id ? state.articles.find((item) => item.id === id) : emptyArticle();
  if (!article) return;
  currentId = id;

  $("#editor-title").textContent = id ? "Sunting artikel" : "Artikel baru";
  $("#delete-article").hidden = !id;
  $("#slug-help").textContent = id
    ? `ID permanen: ${id}. Mengubah slug akan mengubah URL artikel.`
    : "ID permanen dibuat dari slug saat artikel pertama disimpan.";

  field("title").value = article.title;
  field("slug").value = article.slug;
  field("excerpt").value = article.excerpt;
  field("content").value = bodyParagraphs(article).join("\n\n");
  field("keyTakeaways").value = (article.keyTakeaways ?? []).join("\n");
  renderFaqEditor(article.faq ?? []);
  field("status").value = article.status;
  field("publishedAt").value = article.publishedAt;
  field("featured").checked = article.featured;
  field("imageAlt").value = article.imageAlt;
  field("seoTitle").value = article.seo.title;
  field("seoDescription").value = article.seo.description;

  fillSelect($("#category-select"), state.categories.map((c) => [c.slug, c.name]), article.category);
  fillSelect($("#author-select"), state.authors.map((a) => [a.slug, a.name]), article.author);
  const images = state.images.includes(article.coverImage)
    ? state.images
    : [article.coverImage, ...state.images];
  fillSelect($("#cover-select"), images.map((path) => [path, path]), article.coverImage);
  for (const radio of form.querySelectorAll('[name="coverKind"]')) {
    radio.checked = radio.value === article.coverKind;
  }
  renderTagOptions(article.tags);

  $("#form-error").hidden = true;
  $("#cover-upload").value = "";
  savedSnapshot = JSON.stringify(readForm());
  updateDerived();
  renderArticleList();
}

function readContent() {
  return field("content")
    .value.split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

function readForm() {
  return {
    title: field("title").value.trim(),
    slug: field("slug").value.trim(),
    excerpt: field("excerpt").value.trim(),
    content: readContent(),
    keyTakeaways: readKeyTakeaways(),
    faq: readFaq(),
    category: field("category").value,
    author: field("author").value,
    coverImage: field("coverImage").value,
    coverKind: form.querySelector('[name="coverKind"]:checked')?.value ?? "instagram",
    imageAlt: field("imageAlt").value.trim(),
    tags: [...form.querySelectorAll('[name="tags"]:checked')].map((input) => input.value),
    status: field("status").value,
    featured: field("featured").checked,
    publishedAt: field("publishedAt").value,
    seo: {
      title: field("seoTitle").value.trim(),
      description: field("seoDescription").value.trim(),
    },
  };
}

function isDirty() {
  return !$("#panel-articles").hidden && JSON.stringify(readForm()) !== savedSnapshot;
}

function confirmDiscard() {
  return !isDirty() || window.confirm("Perubahan belum disimpan. Buang perubahan?");
}

window.addEventListener("beforeunload", (event) => {
  if (isDirty()) event.preventDefault();
});

function setCount(node, length, range) {
  node.textContent = `${length} karakter (ideal ${range.min}–${range.max})`;
  node.classList.toggle("is-good", length >= range.min && length <= range.max);
  node.classList.toggle("is-bad", length > range.max || (length > 0 && length < range.min));
}

function updateDerived() {
  const data = readForm();
  $("#content-count").textContent = String(data.content.length);
  $("#dirty-flag").hidden = JSON.stringify(data) === savedSnapshot;

  setCount($("#seo-title-count"), data.seo.title.length, SEO_TITLE);
  setCount($("#seo-desc-count"), data.seo.description.length, SEO_DESC);

  $("#serp-url").textContent = `${SITE_URL} › artikel › ${data.slug || "slug-artikel"}`;
  $("#serp-title").textContent = data.seo.title || data.title || "Judul SEO";
  $("#serp-desc").textContent =
    data.seo.description || data.excerpt || "Deskripsi yang tampil di hasil pencarian.";

  const preview = $("#cover-preview");
  preview.hidden = !data.coverImage;
  if (data.coverImage) preview.src = data.coverImage;

  const previewLink = $("#preview-link");
  const saved = currentId && state.articles.find((article) => article.id === currentId);
  previewLink.hidden = !saved;
  if (saved) previewLink.href = `/artikel/${saved.slug}/`;

  const words = data.content.join(" ").split(/\s+/).filter(Boolean).length;
  const keyword = data.title.split(/\s+/).slice(0, 2).join(" ").toLowerCase();
  const checks = [
    [data.seo.title.length >= SEO_TITLE.min && data.seo.title.length <= SEO_TITLE.max, "Judul SEO 30–60 karakter"],
    [data.seo.description.length >= SEO_DESC.min && data.seo.description.length <= SEO_DESC.max, "Deskripsi SEO 120–160 karakter"],
    [data.slug.length > 0 && data.slug.length <= 60 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug), "Slug pendek dan valid"],
    [data.imageAlt.length >= 10, "Teks alternatif gambar deskriptif"],
    [data.tags.length > 0, "Minimal satu topik"],
    [words >= 300, `Isi minimal 300 kata (sekarang ${words})`],
    [!keyword || data.excerpt.toLowerCase().includes(keyword), "Ringkasan memuat kata kunci dari judul"],
  ];
  $("#seo-checks").replaceChildren(
    ...checks.map(([ok, label]) => el("li", { className: ok ? "" : "is-bad", text: label })),
  );
}

form.addEventListener("input", updateDerived);
form.addEventListener("change", updateDerived);

field("title").addEventListener("input", () => {
  if (!currentId && !field("slug").dataset.touched) {
    field("slug").value = slugify(field("title").value);
    updateDerived();
  }
});
field("slug").addEventListener("input", () => {
  field("slug").dataset.touched = "1";
});

$("#slug-from-title").addEventListener("click", () => {
  field("slug").value = slugify(field("title").value);
  updateDerived();
});

$("#seo-fill").addEventListener("click", () => {
  const title = field("title").value.trim();
  const excerpt = field("excerpt").value.trim();
  if (!field("seoTitle").value.trim()) {
    field("seoTitle").value = title.length > SEO_TITLE.max ? `${title.slice(0, SEO_TITLE.max - 1).trimEnd()}…` : title;
  }
  if (!field("seoDescription").value.trim()) {
    field("seoDescription").value =
      excerpt.length > SEO_DESC.max ? `${excerpt.slice(0, SEO_DESC.max - 1).trimEnd()}…` : excerpt;
  }
  updateDerived();
});

$("#new-article").addEventListener("click", () => {
  if (!confirmDiscard()) return;
  delete field("slug").dataset.touched;
  loadArticle(null);
  field("title").focus();
});

function validate(data) {
  const required = [
    ["title", data.title, "Judul wajib diisi."],
    ["slug", data.slug, "Slug wajib diisi."],
    ["excerpt", data.excerpt, "Ringkasan wajib diisi."],
    ["content", data.content.length, "Isi naskah wajib diisi."],
    ["imageAlt", data.imageAlt, "Teks alternatif gambar wajib diisi."],
    ["seoTitle", data.seo.title, "Judul SEO wajib diisi."],
    ["seoDescription", data.seo.description, "Deskripsi SEO wajib diisi."],
    ["publishedAt", data.publishedAt, "Tanggal terbit wajib diisi."],
  ];
  for (const input of form.querySelectorAll("[aria-invalid]")) input.removeAttribute("aria-invalid");
  for (const [name, value, message] of required) {
    if (!value) {
      field(name).setAttribute("aria-invalid", "true");
      field(name).focus();
      return message;
    }
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug)) {
    field("slug").setAttribute("aria-invalid", "true");
    field("slug").focus();
    return "Slug hanya boleh huruf kecil, angka, dan tanda hubung.";
  }
  if (!data.coverImage) return "Pilih atau unggah gambar sampul.";
  return null;
}

function showFormError(message) {
  const node = $("#form-error");
  node.textContent = message;
  node.hidden = !message;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = readForm();
  const error = validate(data);
  showFormError(error);
  if (error) return;

  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const result = currentId
      ? await api(`/articles/${currentId}`, { method: "PUT", body: data })
      : await api("/articles", { method: "POST", body: data });
    delete field("slug").dataset.touched;
    loadArticle(result.article.id);
    toast("Artikel tersimpan.");
  } catch (err) {
    showFormError(err.message);
    toast(err.message, true);
  } finally {
    submit.disabled = false;
  }
});

$("#delete-article").addEventListener("click", async () => {
  const article = state.articles.find((item) => item.id === currentId);
  if (!article) return;
  if (!window.confirm(`Hapus "${article.title}"? Tindakan ini tidak bisa dibatalkan.`)) return;
  try {
    await api(`/articles/${currentId}`, { method: "DELETE" });
    savedSnapshot = "";
    loadArticle(state.articles[0]?.id ?? null);
    toast("Artikel dihapus.");
  } catch (err) {
    toast(err.message, true);
  }
});

$("#cover-upload").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    toast("Gambar maksimal 5 MB.", true);
    event.target.value = "";
    return;
  }
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Gagal membaca berkas."));
    reader.readAsDataURL(file);
  });
  const coverKind = form.querySelector('[name="coverKind"]:checked')?.value ?? "instagram";
  try {
    const result = await api("/upload", {
      method: "POST",
      body: { filename: file.name, folder: coverKind === "instagram" ? "ig" : "assets", data },
    });
    fillSelect($("#cover-select"), state.images.map((path) => [path, path]), result.path);
    updateDerived();
    toast("Gambar terunggah.");
  } catch (err) {
    toast(err.message, true);
  } finally {
    event.target.value = "";
  }
});

/* ---------- Homepage ---------- */

function renderHomepage() {
  homepageDraft = structuredClone(state.homepage);
  const options = [...state.articles]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((article) => [article.id, articleLabel(article)]);
  fillSelect($("#featured-select"), options, homepageDraft.featuredId);
  fillSelect($("#drive-select"), options, homepageDraft.driveSafelyId);
  renderLatest(options);
}

function renderLatest(options) {
  const list = $("#latest-list");
  const titleOf = (id) => {
    const article = state.articles.find((item) => item.id === id);
    return article ? articleLabel(article) : `${id} (tidak ditemukan)`;
  };

  list.replaceChildren(
    ...homepageDraft.latestIds.map((id, index) => {
      const move = (delta) => {
        const target = index + delta;
        if (target < 0 || target >= homepageDraft.latestIds.length) return;
        const ids = homepageDraft.latestIds;
        [ids[index], ids[target]] = [ids[target], ids[index]];
        renderLatest(options);
      };
      const up = el("button", { type: "button", className: "btn btn-small", text: "↑", ariaLabel: "Naikkan" });
      const down = el("button", { type: "button", className: "btn btn-small", text: "↓", ariaLabel: "Turunkan" });
      const remove = el("button", { type: "button", className: "btn btn-small btn-danger", text: "Lepas" });
      up.disabled = index === 0;
      down.disabled = index === homepageDraft.latestIds.length - 1;
      up.addEventListener("click", () => move(-1));
      down.addEventListener("click", () => move(1));
      remove.addEventListener("click", () => {
        homepageDraft.latestIds.splice(index, 1);
        renderLatest(options);
      });
      return el("li", {}, [el("span", { text: titleOf(id) }), up, down, remove]);
    }),
  );

  const available = options.filter(([id]) => !homepageDraft.latestIds.includes(id));
  fillSelect($("#latest-add"), available);
  $("#latest-add-btn").disabled = available.length === 0;
}

$("#latest-add-btn").addEventListener("click", () => {
  const id = $("#latest-add").value;
  if (!id || homepageDraft.latestIds.includes(id)) return;
  homepageDraft.latestIds.push(id);
  renderLatest(
    state.articles.map((article) => [article.id, articleLabel(article)]),
  );
});

$("#homepage-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = {
    featuredId: $("#featured-select").value,
    driveSafelyId: $("#drive-select").value,
    latestIds: homepageDraft.latestIds,
  };
  try {
    await api("/homepage", { method: "PUT", body });
    renderHomepage();
    toast("Kurasi beranda tersimpan.");
  } catch (err) {
    toast(err.message, true);
  }
});

/* ---------- Topics ---------- */

function renderTopics() {
  const usage = (slug) => state.articles.filter((article) => article.tags.includes(slug)).length;
  $("#topic-list").replaceChildren(
    ...state.topics.map((topic) => {
      const count = usage(topic.slug);
      const remove = el("button", { type: "button", className: "btn btn-small btn-danger", text: "Hapus" });
      remove.disabled = count > 0;
      remove.title = count > 0 ? "Lepaskan topik dari semua artikel dulu." : "";
      remove.addEventListener("click", async () => {
        if (!window.confirm(`Hapus topik "${topic.label}"?`)) return;
        try {
          await api(`/topics/${topic.slug}`, { method: "DELETE" });
          renderTopics();
          toast("Topik dihapus.");
        } catch (err) {
          toast(err.message, true);
        }
      });
      return el("li", {}, [
        el("span", {}, [topic.label, el("code", { text: topic.slug })]),
        el("small", { text: `${count} artikel` }),
        remove,
      ]);
    }),
  );
}

$("#topic-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("#topic-label");
  try {
    await api("/topics", { method: "POST", body: { label: input.value } });
    input.value = "";
    renderTopics();
    toast("Topik ditambahkan.");
  } catch (err) {
    toast(err.message, true);
  }
});

/* ---------- Start & Auth ---------- */

function showLogin(message = "") {
  $("#admin-shell").hidden = true;
  $("#auth-screen").hidden = false;
  const errNode = $("#login-error");
  errNode.textContent = message;
  errNode.hidden = !message;
}

async function enterAdmin(user = null) {
  $("#auth-screen").hidden = true;
  $("#admin-shell").hidden = false;
  if (user) {
    $("#auth-info").hidden = false;
    $("#auth-email").textContent = user.email ?? user.id;
    $("#cms-mode-label").textContent = "Supabase Auth";
    $("#cms-mode-hint").textContent =
      "Terhubung langsung ke Supabase. Artikel draf tidak tampil di situs publik.";
  } else {
    $("#auth-info").hidden = true;
    $("#cms-mode-label").textContent = "Mode lokal";
    $("#cms-mode-hint").textContent =
      "Tanpa login. Hanya aktif saat npm run dev.";
  }
  state = await api("/state");
  loadArticle(
    state.articles.find((article) => article.featured)?.id ??
      state.articles[0]?.id ??
      null,
  );
}

async function verifyAndEnterSupabase(session) {
  if (!session?.user) {
    showLogin();
    return;
  }
  const { data: adminRow, error } = await supabaseClient
    .from("admin_users")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (error) {
    showLogin(`Gagal memeriksa hak akses admin: ${error.message}`);
    return;
  }
  if (!adminRow) {
    await supabaseClient.auth.signOut();
    showLogin(
      "Akun ini belum terdaftar sebagai admin di tabel public.admin_users.",
    );
    return;
  }

  await enterAdmin(session.user);
}

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = $("#login-submit");
  const email = event.currentTarget.elements.namedItem("email").value.trim();
  const password = event.currentTarget.elements.namedItem("password").value;
  if (!email || !password) {
    showLogin("Email dan password wajib diisi.");
    return;
  }
  submit.disabled = true;
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      showLogin(error.message);
      return;
    }
    await verifyAndEnterSupabase(data.session);
  } catch (err) {
    showLogin(err.message);
  } finally {
    submit.disabled = false;
  }
});

$("#logout-btn").addEventListener("click", async () => {
  if (!confirmDiscard()) return;
  if (supabaseClient) await supabaseClient.auth.signOut();
  savedSnapshot = "";
  currentId = null;
  showLogin();
});

async function start() {
  try {
    const configRes = await fetch("./config.json", { cache: "no-store" });
    const config = await configRes.json().catch(() => ({ mode: "local" }));
    if (config.mode === "supabase" && config.supabaseUrl && config.supabaseAnonKey) {
      if (!window.supabase?.createClient) {
        throw new Error("Library Supabase gagal dimuat dari ./vendor/supabase.js.");
      }
      cmsMode = "supabase";
      supabaseClient = window.supabase.createClient(
        config.supabaseUrl,
        config.supabaseAnonKey,
      );
      const imagesRes = await fetch("./images.json", { cache: "no-store" }).catch(() => null);
      if (imagesRes?.ok) {
        const imgData = await imagesRes.json().catch(() => ({}));
        localAssets = Array.isArray(imgData.images) ? imgData.images : [];
      }
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) {
        showLogin(error.message);
        return;
      }
      await verifyAndEnterSupabase(data.session);
      return;
    }

    const isLocalhost =
      location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (!isLocalhost) {
      $("#login-submit").disabled = true;
      showLogin(
        "SUPABASE_URL dan SUPABASE_ANON_KEY belum diisi pada Build Variables di Cloudflare Workers. Tambahkan kedua variabel tersebut lalu jalankan redeploy.",
      );
      return;
    }

    cmsMode = "local";
    await enterAdmin(null);
  } catch (err) {
    toast(err.message, true);
    showLogin(err.message);
  }
}

start();
