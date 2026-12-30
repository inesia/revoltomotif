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
let contentEditor = null;
let selectedTags = new Set();
let currentUser = null;
let currentRole = "super_admin";
let teamUsers = [];

const ROLE_LABELS = {
  super_admin: "Super Admin",
  editor: "Editor",
  contributor: "Kontributor",
};

function isSuperAdmin() {
  return currentRole === "super_admin";
}

function canEditGlobal() {
  return currentRole === "super_admin" || currentRole === "editor";
}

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
        .select("featured_id, latest_ids, drive_safely_id, site_tagline")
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
      siteTagline: hp?.site_tagline || "Dead Press Society",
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
      status: canEditGlobal() ? body.status : "draft",
      featured: canEditGlobal() ? body.featured : false,
      published_at: body.publishedAt,
      updated_at: now,
      seo_title: body.seo.title,
      seo_description: body.seo.description,
      ...(currentUser?.id ? { created_by: currentUser.id } : {}),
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
    const payload = {
      id: "default",
      featured_id: body.featuredId || null,
      latest_ids: body.latestIds ?? [],
      drive_safely_id: body.driveSafelyId || null,
      site_tagline: body.siteTagline || "Dead Press Society",
      updated_at: new Date().toISOString(),
    };
    let { error } = await supabaseClient.from("homepage_settings").upsert(payload);
    if (error && /site_tagline/i.test(error.message)) {
      delete payload.site_tagline;
      const fallback = await supabaseClient.from("homepage_settings").upsert(payload);
      error = fallback.error;
    }
    if (error) throw new Error(error.message);
    state = await fetchSupabaseState();
    return { state };
  }

  if (path === "/categories" && method === "POST") {
    const slug = slugify(body.name);
    if (!slug) throw new Error("Nama rubrik tidak valid.");
    const { error } = await supabaseClient.from("categories").insert({
      slug,
      name: body.name.trim(),
      nav_label: body.navLabel.trim(),
      sort_order: state.categories.length,
    });
    if (error) throw new Error(error.message);
    state = await fetchSupabaseState();
    return { category: state.categories.find((c) => c.slug === slug), state };
  }

  const catMatch = path.match(/^\/categories\/([a-z0-9-]+)$/);
  if (catMatch && method === "PUT") {
    const { error } = await supabaseClient
      .from("categories")
      .update({
        name: body.name.trim(),
        nav_label: body.navLabel.trim(),
        ...(typeof body.sortOrder === "number" ? { sort_order: body.sortOrder } : {}),
      })
      .eq("slug", catMatch[1]);
    if (error) throw new Error(error.message);
    state = await fetchSupabaseState();
    return { category: state.categories.find((c) => c.slug === catMatch[1]), state };
  }
  if (catMatch && method === "DELETE") {
    if (state.articles.some((a) => a.category === catMatch[1])) {
      throw new Error("Rubrik masih dipakai artikel.");
    }
    const { error } = await supabaseClient.from("categories").delete().eq("slug", catMatch[1]);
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

/* ---------- View Switching & Tabs ---------- */

function showArticlesView(view) {
  const isIndex = view === "index";
  $("#articles-index-view").hidden = !isIndex;
  $("#article-form").hidden = isIndex;
  if (isIndex) renderArticleList();
}

function showEditorTab(name) {
  for (const button of document.querySelectorAll("[data-editor-tab]")) {
    button.setAttribute("aria-selected", String(button.dataset.editorTab === name));
  }
  for (const section of document.querySelectorAll(".editor-section")) {
    section.hidden = section.id !== `etab-${name}`;
  }
}

for (const button of document.querySelectorAll("[data-editor-tab]")) {
  button.addEventListener("click", () => showEditorTab(button.dataset.editorTab));
}

$("#back-to-list").addEventListener("click", () => {
  if (!confirmDiscard()) return;
  savedSnapshot = JSON.stringify(readForm());
  currentId = null;
  showArticlesView("index");
});

function showTab(name) {
  if (name !== "articles" && !confirmDiscard()) return;
  for (const button of document.querySelectorAll("[data-tab]")) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === name));
  }
  for (const panel of document.querySelectorAll(".panel")) {
    panel.hidden = panel.id !== `panel-${name}`;
  }
  if (name === "articles") {
    renderCategoryFilter();
    showArticlesView("index");
  }
  if (name === "homepage") renderHomepage();
  if (name === "topics") renderTopics();
  if (name === "users") renderUsersPanel();
}

for (const button of document.querySelectorAll("[data-tab]")) {
  button.addEventListener("click", () => showTab(button.dataset.tab));
}

/* ---------- SEO/GEO Score Helper ---------- */

function evaluateChecks(data) {
  const words = data.content.join(" ").split(/\s+/).filter(Boolean).length;
  const h2Count = data.content.filter((block) => block.trim().startsWith("## ")).length;
  const keyword = data.title.split(/\s+/).slice(0, 2).join(" ").toLowerCase();
  const keyTakeaways = data.keyTakeaways ?? [];
  const faq = data.faq ?? [];
  const checks = [
    [data.seo.title.length >= SEO_TITLE.min && data.seo.title.length <= SEO_TITLE.max, "Judul SEO 30–60 karakter"],
    [data.seo.description.length >= SEO_DESC.min && data.seo.description.length <= SEO_DESC.max, "Deskripsi SEO 120–160 karakter"],
    [data.slug.length > 0 && data.slug.length <= 60 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug), "Slug pendek dan valid"],
    [data.imageAlt.length >= 10, "Teks alternatif gambar deskriptif"],
    [data.tags.length > 0, "Minimal satu topik"],
    [words >= 300, `Isi minimal 300 kata (sekarang ${words})`],
    [!keyword || data.excerpt.toLowerCase().includes(keyword), "Ringkasan memuat kata kunci dari judul"],
    [h2Count >= 2, `GEO: minimal 2 subjudul ## H2 (sekarang ${h2Count})`],
    [keyTakeaways.length >= 3, `GEO: minimal 3 Poin Utama (sekarang ${keyTakeaways.length})`],
    [faq.length >= 3, `GEO: minimal 3 item FAQ (sekarang ${faq.length})`],
  ];
  const passed = checks.filter(([ok]) => ok).length;
  return { checks, passed, total: checks.length, words };
}

/* ---------- Article Table Index ---------- */

function renderCategoryFilter() {
  const select = $("#category-filter");
  const current = select.value || "all";
  fillSelect(
    select,
    [["all", "Semua rubrik"], ...state.categories.map((c) => [c.slug, c.name])],
    current,
  );
}

function renderArticleList() {
  const query = $("#article-search").value.trim().toLowerCase();
  const status = $("#status-filter").value;
  const category = $("#category-filter").value;
  const tbody = $("#article-table-body");
  const items = [...state.articles]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter(
      (article) =>
        (status === "all" || article.status === status) &&
        (category === "all" || article.category === category) &&
        (!query ||
          article.title.toLowerCase().includes(query) ||
          article.slug.includes(query)),
    );

  const published = state.articles.filter((article) => article.status === "published").length;
  $("#article-count").textContent =
    `${state.articles.length} total · ${published} terbit · ${state.articles.length - published} draf`;

  tbody.replaceChildren(
    ...items.map((article) => {
      const { passed, total } = evaluateChecks(article);
      const scoreClass =
        passed >= 8 ? "badge-score-good" : passed >= 5 ? "badge-score-mid" : "badge-score-low";
      const thumb = el("img", {
        className: "thumb",
        src: article.coverImage || "",
        alt: "",
        loading: "lazy",
      });
      const tr = el("tr", {}, [
        el("td", { className: "col-cover" }, [thumb]),
        el("td", {}, [
          el("div", { className: "row-title", text: article.title }),
          el("div", { className: "row-sub", text: `/artikel/${article.slug}/` }),
        ]),
        el("td", { className: "col-cat", text: categoryName(article.category) }),
        el("td", { className: "col-status" }, [
          el("span", {
            className: `badge badge-${article.status}`,
            text: article.status === "published" ? "Terbit" : "Draf",
          }),
        ]),
        el("td", { className: "col-date", text: article.publishedAt }),
        el("td", { className: "col-score" }, [
          el("span", {
            className: `badge ${scoreClass}`,
            text: `${passed}/${total}`,
          }),
        ]),
      ]);
      tr.addEventListener("click", () => {
        showEditorTab("write");
        loadArticle(article.id);
        showArticlesView("editor");
      });
      return tr;
    }),
  );

  $("#article-empty").hidden = items.length > 0;
}

$("#article-search").addEventListener("input", renderArticleList);
$("#status-filter").addEventListener("change", renderArticleList);
$("#category-filter").addEventListener("change", renderArticleList);

/* ---------- Editor ---------- */

function fillSelect(select, options, value) {
  select.replaceChildren(
    ...options.map(([optionValue, label]) => el("option", { value: optionValue, text: label })),
  );
  if (value !== undefined) select.value = value;
}

/* ---------- Tiptap WYSIWYG Editor ---------- */

function syncToolbarState() {
  if (!contentEditor) return;
  for (const btn of document.querySelectorAll(".tiptap-toolbar [data-cmd]")) {
    const cmd = btn.dataset.cmd;
    let active = false;
    if (cmd === "h2") active = contentEditor.isActive("heading", { level: 2 });
    else if (cmd === "h3") active = contentEditor.isActive("heading", { level: 3 });
    else if (["bold", "italic", "bulletList", "orderedList", "blockquote", "link"].includes(cmd)) {
      active = contentEditor.isActive(cmd);
    }
    btn.classList.toggle("is-active", active);
  }
}

function initEditor() {
  const host = $("#content-editor");
  if (!host || contentEditor) return;
  if (!window.RevoltEditor?.create) {
    throw new Error("Editor Tiptap gagal dimuat dari ./vendor/editor.js.");
  }
  contentEditor = window.RevoltEditor.create({
    element: host,
    onUpdate: () => {
      syncToolbarState();
      updateDerived();
    },
    onSelectionUpdate: syncToolbarState,
  });

  for (const btn of document.querySelectorAll(".tiptap-toolbar [data-cmd]")) {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.cmd;
      if (cmd === "bold") contentEditor.toggleBold();
      else if (cmd === "italic") contentEditor.toggleItalic();
      else if (cmd === "h2") contentEditor.toggleHeading(2);
      else if (cmd === "h3") contentEditor.toggleHeading(3);
      else if (cmd === "bulletList") contentEditor.toggleBulletList();
      else if (cmd === "orderedList") contentEditor.toggleOrderedList();
      else if (cmd === "blockquote") contentEditor.toggleBlockquote();
      else if (cmd === "undo") contentEditor.undo();
      else if (cmd === "redo") contentEditor.redo();
      else if (cmd === "image") openBodyGallery("single");
      else if (cmd === "carousel") openBodyGallery("carousel");
      else if (cmd === "link") {
        const current = contentEditor.getLink();
        const url = window.prompt(
          "Masukkan URL tautan (https://, http://, atau /path). Kosongkan untuk menghapus tautan:",
          current,
        );
        if (url === null) return;
        const ok = contentEditor.setLink(url);
        if (!ok) toast("URL tidak aman. Gunakan https://, http://, atau path relatif /.", true);
      }
      syncToolbarState();
      updateDerived();
    });
  }
}

/* ---------- Topic Picker with Search & Inline Add ---------- */

function renderTagOptions(selected = [...selectedTags]) {
  selectedTags = new Set(selected);
  const query = ($("#topic-search")?.value ?? "").trim();
  const needle = query.toLowerCase();
  const filtered = state.topics.filter(
    (topic) =>
      !needle ||
      topic.label.toLowerCase().includes(needle) ||
      topic.slug.includes(slugify(needle)),
  );

  const container = $("#tag-options");
  container.replaceChildren(
    ...filtered.map((topic) => {
      const checkbox = el("input", {
        type: "checkbox",
        name: "tags",
        value: topic.slug,
        checked: selectedTags.has(topic.slug),
      });
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selectedTags.add(topic.slug);
        else selectedTags.delete(topic.slug);
        updateDerived();
      });
      return el("label", {}, [checkbox, topic.label]);
    }),
  );

  if (filtered.length === 0) {
    container.append(
      el("small", {
        text: needle
          ? "Topik belum ada. Klik tombol Tambah di atas."
          : "Belum ada topik.",
      }),
    );
  }

  const inlineBtn = $("#topic-inline-add");
  if (inlineBtn) {
    const slug = slugify(query);
    const exists = state.topics.some(
      (topic) => topic.slug === slug || topic.label.toLowerCase() === needle,
    );
    inlineBtn.hidden = !canEditGlobal() || !query || !slug || exists;
    inlineBtn.textContent = `+ Tambah topik "${query}"`;
  }
}

$("#topic-search").addEventListener("input", () => renderTagOptions());

$("#topic-inline-add").addEventListener("click", async () => {
  const input = $("#topic-search");
  const label = input.value.trim();
  if (!label) return;
  const btn = $("#topic-inline-add");
  btn.disabled = true;
  try {
    const res = await api("/topics", { method: "POST", body: { label } });
    const addedSlug = res.topic?.slug ?? slugify(label);
    if (addedSlug) selectedTags.add(addedSlug);
    input.value = "";
    renderTagOptions();
    updateDerived();
    toast(`Topik "${label}" ditambahkan & dipilih.`);
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
  }
});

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
  $("#delete-article").hidden = !id || !canEditGlobal();
  $("#slug-help").textContent = id
    ? `ID permanen: ${id}. Mengubah slug akan mengubah URL artikel.`
    : "ID permanen dibuat dari slug saat artikel pertama disimpan.";

  const statusSelect = field("status");
  const featuredInput = field("featured");
  if (!canEditGlobal()) {
    statusSelect.value = "draft";
    statusSelect.disabled = true;
    featuredInput.checked = false;
    featuredInput.disabled = true;
    $("#status-role-note").hidden = false;
  } else {
    statusSelect.disabled = false;
    featuredInput.disabled = false;
    $("#status-role-note").hidden = true;
  }

  field("title").value = article.title;
  field("slug").value = article.slug;
  field("excerpt").value = article.excerpt;
  initEditor();
  contentEditor.setBlocks(bodyParagraphs(article));
  syncToolbarState();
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
  setCoverImage(article.coverImage);
  for (const radio of form.querySelectorAll('[name="coverKind"]')) {
    radio.checked = radio.value === article.coverKind;
  }
  if ($("#topic-search")) $("#topic-search").value = "";
  renderTagOptions(article.tags);

  $("#form-error").hidden = true;
  $("#cover-upload").value = "";
  $("#upload-meta").hidden = true;
  savedSnapshot = JSON.stringify(readForm());
  updateDerived();
  renderArticleList();
}

function readContent() {
  return contentEditor ? contentEditor.getBlocks() : [];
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
    tags: [...selectedTags],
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
  return (
    !$("#panel-articles").hidden &&
    !$("#article-form").hidden &&
    JSON.stringify(readForm()) !== savedSnapshot
  );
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
  const filenameEl = $("#cover-filename");
  if (filenameEl) {
    filenameEl.hidden = !data.coverImage;
    filenameEl.textContent = data.coverImage ? imageLabel(data.coverImage) : "";
    filenameEl.title = data.coverImage || "";
  }

  const previewLink = $("#preview-link");
  const saved = currentId && state.articles.find((article) => article.id === currentId);
  const canPreviewLive = Boolean(saved && saved.status === "published");
  previewLink.hidden = !saved;
  if (saved) {
    if (canPreviewLive) {
      previewLink.href = `/artikel/${saved.slug}/`;
      previewLink.textContent = "Lihat live ↗";
      previewLink.title = "Membuka halaman publik. Perubahan terbaru tampil setelah rebuild.";
      previewLink.classList.remove("is-disabled");
      previewLink.removeAttribute("aria-disabled");
      previewLink.removeAttribute("tabindex");
    } else {
      previewLink.removeAttribute("href");
      previewLink.textContent = "Draf (belum live)";
      previewLink.title = "Artikel berstatus draf tidak dipublikasikan ke situs statis.";
      previewLink.classList.add("is-disabled");
      previewLink.setAttribute("aria-disabled", "true");
      previewLink.setAttribute("tabindex", "-1");
    }
  }

  const { checks, passed, total, words } = evaluateChecks(data);
  const readMins = Math.max(1, Math.ceil(words / 180));
  $("#write-stats").textContent = `${words} kata · ${readMins} mnt baca`;

  const pct = Math.round((passed / total) * 100);
  $("#score-label").textContent = `${passed}/${total}`;
  const bar = $("#score-bar");
  bar.style.width = `${pct}%`;
  bar.classList.toggle("is-good", passed >= 8);
  bar.classList.toggle("is-low", passed < 5);
  $("#score-hint").textContent =
    passed >= 8
      ? "Siap tayang! Skor SEO & GEO sudah sangat baik."
      : "Lengkapi daftar cek di tab GEO & FAQ dan SEO & SERP.";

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
  delete field("slug").dataset.touched;
  showEditorTab("write");
  loadArticle(null);
  showArticlesView("editor");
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
      if (name === "content") {
        showEditorTab("write");
        contentEditor?.focus();
        return message;
      }
      const targetTab = name === "seoTitle" || name === "seoDescription" ? "seo" : "write";
      if (targetTab === "seo" || name === "title" || name === "slug" || name === "excerpt") {
        showEditorTab(targetTab);
      }
      field(name).setAttribute("aria-invalid", "true");
      field(name).focus();
      return message;
    }
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug)) {
    showEditorTab("write");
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
    toast(
      cmsMode === "supabase"
        ? "Artikel tersimpan ke Supabase (tampil di situs publik setelah rebuild)."
        : "Artikel tersimpan.",
    );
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
    currentId = null;
    showArticlesView("index");
    toast("Artikel dihapus.");
  } catch (err) {
    toast(err.message, true);
  }
});

/* ---------- Body Image & Carousel Builder Modal ---------- */

let bodyGalleryMode = "carousel";
let bodyGallerySelection = [];

function renderBodyGalleryQueue() {
  const queue = $("#body-gallery-selected");
  const count = $("#body-gallery-count");
  const insertBtn = $("#insert-body-gallery");
  const asCarousel = $("#body-gallery-as-carousel").checked;

  count.textContent = `${bodyGallerySelection.length} gambar dipilih`;
  insertBtn.disabled = bodyGallerySelection.length === 0;
  queue.hidden = bodyGallerySelection.length === 0;

  queue.replaceChildren(
    ...bodyGallerySelection.map((item, index) => {
      const altInput = el("input", {
        type: "text",
        placeholder: `Keterangan / Alt gambar ${index + 1}`,
        value: item.alt,
      });
      altInput.addEventListener("input", () => {
        item.alt = altInput.value;
      });
      const up = el("button", { type: "button", className: "btn btn-small", text: "↑", ariaLabel: "Naikkan" });
      const down = el("button", { type: "button", className: "btn btn-small", text: "↓", ariaLabel: "Turunkan" });
      const remove = el("button", { type: "button", className: "btn btn-small btn-danger", text: "×", ariaLabel: "Hapus" });
      up.disabled = index === 0;
      down.disabled = index === bodyGallerySelection.length - 1;
      up.addEventListener("click", () => {
        [bodyGallerySelection[index - 1], bodyGallerySelection[index]] = [bodyGallerySelection[index], bodyGallerySelection[index - 1]];
        renderBodyGalleryQueue();
      });
      down.addEventListener("click", () => {
        [bodyGallerySelection[index], bodyGallerySelection[index + 1]] = [bodyGallerySelection[index + 1], bodyGallerySelection[index]];
        renderBodyGalleryQueue();
      });
      remove.addEventListener("click", () => {
        bodyGallerySelection.splice(index, 1);
        renderBodyGalleryGrid();
        renderBodyGalleryQueue();
      });
      return el("div", { className: "queue-row" }, [
        el("img", { src: item.src, alt: "" }),
        altInput,
        up,
        down,
        remove,
      ]);
    }),
  );

  if (bodyGalleryMode === "single") {
    insertBtn.textContent = "Sisipkan gambar";
  } else {
    insertBtn.textContent =
      asCarousel && bodyGallerySelection.length >= 2
        ? `Sisipkan Carousel (${bodyGallerySelection.length})`
        : `Sisipkan ${bodyGallerySelection.length || ""} Gambar Berurutan`.trim();
  }
}

function renderBodyGalleryGrid() {
  const grid = $("#body-gallery-grid");
  const query = ($("#body-gallery-search").value ?? "").trim().toLowerCase();
  const items = state.images.filter(
    (path) => !query || imageLabel(path).toLowerCase().includes(query) || path.toLowerCase().includes(query),
  );
  grid.replaceChildren(
    ...items.map((path) => {
      const selected = bodyGallerySelection.some((item) => item.src === path);
      const btn = el("button", { type: "button", className: "gallery-item", title: imageLabel(path) }, [
        el("img", { src: path, alt: imageLabel(path), loading: "lazy" }),
        el("span", { text: imageLabel(path) }),
      ]);
      btn.setAttribute("aria-pressed", String(selected));
      btn.addEventListener("click", () => {
        if (bodyGalleryMode === "single") {
          bodyGallerySelection = [{ src: path, alt: imageLabel(path).replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") }];
        } else {
          const idx = bodyGallerySelection.findIndex((item) => item.src === path);
          if (idx >= 0) bodyGallerySelection.splice(idx, 1);
          else bodyGallerySelection.push({ src: path, alt: imageLabel(path).replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") });
        }
        renderBodyGalleryGrid();
        renderBodyGalleryQueue();
      });
      return btn;
    }),
  );
}

function openBodyGallery(mode) {
  bodyGalleryMode = mode;
  bodyGallerySelection = [];
  $("#body-gallery-search").value = "";
  $("#body-gallery-title").textContent =
    mode === "single" ? "Sisipkan Gambar ke Naskah" : "Sisipkan Galeri / Carousel";
  const toggle = $("#body-gallery-as-carousel");
  toggle.closest("label").hidden = mode === "single";
  toggle.checked = mode === "carousel";
  renderBodyGalleryGrid();
  renderBodyGalleryQueue();
  $("#body-gallery-modal").showModal();
  $("#body-gallery-search").focus();
}

const bodyGalleryModal = $("#body-gallery-modal");
$("#close-body-gallery").addEventListener("click", () => bodyGalleryModal.close());
$("#body-gallery-search").addEventListener("input", renderBodyGalleryGrid);
$("#body-gallery-as-carousel").addEventListener("change", renderBodyGalleryQueue);
bodyGalleryModal.addEventListener("click", (event) => {
  if (event.target === bodyGalleryModal) bodyGalleryModal.close();
});
$("#insert-body-gallery").addEventListener("click", () => {
  if (!bodyGallerySelection.length || !contentEditor) return;
  const lines = bodyGallerySelection.map(
    (item) => `![${(item.alt || "Ilustrasi artikel").replace(/[\[\]]/g, "").trim()}](${item.src})`,
  );
  const useCarousel =
    bodyGalleryMode === "carousel" &&
    $("#body-gallery-as-carousel").checked &&
    lines.length >= 2;
  contentEditor.insertBlocks(
    useCarousel ? [":::carousel", ...lines, ":::"] : lines,
  );
  bodyGalleryModal.close();
  updateDerived();
  toast(useCarousel ? "Carousel disisipkan ke naskah." : "Gambar disisipkan ke naskah.");
});

/* ---------- Visual Gallery Modal ---------- */

function imageLabel(path) {
  if (!path) return "";
  try {
    const clean = path.split("?")[0];
    return decodeURIComponent(clean.slice(clean.lastIndexOf("/") + 1));
  } catch {
    return path.slice(path.lastIndexOf("/") + 1);
  }
}

function setCoverImage(path) {
  $("#cover-select").value = path ?? "";
  updateDerived();
}

function renderGallery() {
  const grid = $("#gallery-grid");
  const query = ($("#gallery-search").value ?? "").trim().toLowerCase();
  const current = $("#cover-select").value;
  const all = current && !state.images.includes(current)
    ? [current, ...state.images]
    : state.images;
  const items = all.filter((path) => !query || imageLabel(path).toLowerCase().includes(query) || path.toLowerCase().includes(query));

  $("#gallery-count").textContent = `${items.length} dari ${all.length} gambar`;
  grid.replaceChildren(
    ...items.map((path) => {
      const btn = el("button", { type: "button", className: "gallery-item", title: imageLabel(path) }, [
        el("img", { src: path, alt: imageLabel(path), loading: "lazy" }),
        el("span", { text: imageLabel(path) }),
      ]);
      btn.setAttribute("aria-pressed", String(path === current));
      btn.addEventListener("click", () => {
        setCoverImage(path);
        $("#gallery-modal").close();
      });
      return btn;
    }),
  );
  $("#gallery-empty").hidden = items.length > 0;
}

const galleryModal = $("#gallery-modal");
$("#open-gallery").addEventListener("click", () => {
  $("#gallery-search").value = "";
  renderGallery();
  galleryModal.showModal();
  $("#gallery-search").focus();
});
$("#close-gallery").addEventListener("click", () => galleryModal.close());
$("#gallery-search").addEventListener("input", renderGallery);
galleryModal.addEventListener("click", (event) => {
  if (event.target === galleryModal) galleryModal.close();
});

/* ---------- Secure Image Validation & Free WebP Compression ---------- */

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_WIDTH = 1600;

async function hasValidImageMagicBytes(file) {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (head.length < 12) return false;
  // JPEG: FF D8 FF
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return true;
  // WEBP: RIFF....WEBP
  if (
    head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
    head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50
  ) return true;
  // AVIF: ....ftyp
  if (head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70) return true;
  return false;
}

async function compressToWebp(file) {
  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / bitmap.width : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise((resolve) =>
    canvas.toBlob((out) => resolve(out), "image/webp", 0.85),
  );
  if (!blob) throw new Error("Gagal mengonversi gambar ke WebP.");
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Gagal membaca hasil kompresi gambar."));
    reader.readAsDataURL(blob);
  });
  const baseName = file.name.replace(/\.[^.]+$/, "") || "sampul";
  return {
    filename: `${baseName}.webp`,
    data: dataUrl,
    width,
    height,
    bytes: blob.size,
  };
}

async function handleCoverFile(file) {
  if (!file) return;
  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    toast("Format tidak didukung. Hanya JPG, PNG, WEBP, atau AVIF (SVG diblokir demi keamanan).", true);
    return;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    toast("Gambar maksimal 5 MB.", true);
    return;
  }
  const magicOk = await hasValidImageMagicBytes(file);
  if (!magicOk) {
    toast("Isi berkas tidak cocok dengan format gambar asli.", true);
    return;
  }

  const meta = $("#upload-meta");
  meta.hidden = false;
  meta.textContent = "Mengompres ke WebP & mengunggah…";

  try {
    const converted = await compressToWebp(file);
    const coverKind = form.querySelector('[name="coverKind"]:checked')?.value ?? "instagram";
    const result = await api("/upload", {
      method: "POST",
      body: {
        filename: converted.filename,
        folder: coverKind === "instagram" ? "ig" : "assets",
        data: converted.data,
      },
    });
    setCoverImage(result.path);
    const kb = Math.max(1, Math.round(converted.bytes / 1024));
    meta.textContent = `Terunggah: ${converted.width}×${converted.height}px · ${kb} KB WebP`;
    toast("Gambar berhasil dikompres ke WebP & diunggah.");
  } catch (err) {
    meta.hidden = true;
    toast(err.message, true);
  }
}

$("#cover-upload").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  await handleCoverFile(file);
});

const dropzone = $("#cover-dropzone");
if (dropzone) {
  for (const type of ["dragenter", "dragover"]) {
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragover");
    });
  }
  for (const type of ["dragleave", "drop"]) {
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragover");
    });
  }
  dropzone.addEventListener("drop", async (event) => {
    const file = event.dataTransfer?.files?.[0];
    await handleCoverFile(file);
  });
}

/* ---------- Homepage ---------- */

function updateHomepageWarnings() {
  const articleById = (id) => state.articles.find((item) => item.id === id);

  const featured = articleById($("#featured-select").value);
  const featuredWarn = $("#featured-warn");
  if (featured && featured.status !== "published") {
    featuredWarn.textContent = "Artikel ini masih berstatus draf dan tidak akan tampil sebagai headline publik.";
    featuredWarn.hidden = false;
  } else {
    featuredWarn.hidden = true;
  }

  const drive = articleById($("#drive-select").value);
  const driveWarn = $("#drive-warn");
  if (drive && drive.status !== "published") {
    driveWarn.textContent = "Artikel ini masih berstatus draf. Banner Drive Safely tidak akan muncul di beranda publik.";
    driveWarn.hidden = false;
  } else {
    driveWarn.hidden = true;
  }

  const draftLatest = homepageDraft.latestIds.filter((id) => {
    const item = articleById(id);
    return item && item.status !== "published";
  });
  const latestWarn = $("#latest-warn");
  if (draftLatest.length > 0) {
    latestWarn.textContent = `${draftLatest.length} artikel di daftar ini masih berstatus draf dan otomatis dilewati di beranda publik.`;
    latestWarn.hidden = false;
  } else {
    latestWarn.hidden = true;
  }
}

function renderHomepage() {
  homepageDraft = structuredClone(state.homepage);
  const options = [...state.articles]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((article) => [article.id, articleLabel(article)]);
  fillSelect($("#featured-select"), options, homepageDraft.featuredId);
  fillSelect($("#drive-select"), options, homepageDraft.driveSafelyId);
  if ($("#site-tagline")) {
    $("#site-tagline").value = homepageDraft.siteTagline ?? "Dead Press Society";
  }
  renderLatest(options);
  updateHomepageWarnings();
}

$("#featured-select").addEventListener("change", updateHomepageWarnings);
$("#drive-select").addEventListener("change", updateHomepageWarnings);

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
  updateHomepageWarnings();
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
    siteTagline: $("#site-tagline")?.value.trim() || "Dead Press Society",
  };
  try {
    await api("/homepage", { method: "PUT", body });
    renderHomepage();
    toast(
      cmsMode === "supabase"
        ? "Kurasi beranda & slogan tersimpan (tampil setelah rebuild)."
        : "Kurasi beranda & slogan tersimpan.",
    );
  } catch (err) {
    toast(err.message, true);
  }
});

/* ---------- Categories (Rubrik) & Topics ---------- */

function renderCategories() {
  const list = $("#category-list");
  if (!list) return;
  const canManage = cmsMode !== "supabase" || isSuperAdmin();
  const catForm = $("#category-form");
  if (catForm) catForm.hidden = !canManage;

  const usage = (slug) => state.articles.filter((a) => a.category === slug).length;
  list.replaceChildren(
    ...state.categories.map((cat) => {
      const count = usage(cat.slug);
      const editBtn = el("button", { type: "button", className: "btn btn-small", text: "Ubah" });
      editBtn.disabled = !canManage;
      editBtn.addEventListener("click", async () => {
        const name = window.prompt("Nama lengkap rubrik:", cat.name);
        if (!name || !name.trim()) return;
        const navLabel = window.prompt("Label pendek di menu header:", cat.navLabel);
        if (!navLabel || !navLabel.trim()) return;
        try {
          await api(`/categories/${cat.slug}`, {
            method: "PUT",
            body: { name: name.trim(), navLabel: navLabel.trim() },
          });
          renderCategories();
          renderCategoryFilter();
          toast("Rubrik diperbarui.");
        } catch (err) {
          toast(err.message, true);
        }
      });

      const removeBtn = el("button", { type: "button", className: "btn btn-small btn-danger", text: "Hapus" });
      removeBtn.disabled = !canManage || count > 0;
      removeBtn.title = count > 0 ? "Pindahkan semua artikel dari rubrik ini dulu." : "";
      removeBtn.addEventListener("click", async () => {
        if (!window.confirm(`Hapus rubrik "${cat.name}"?`)) return;
        try {
          await api(`/categories/${cat.slug}`, { method: "DELETE" });
          renderCategories();
          renderCategoryFilter();
          toast("Rubrik dihapus.");
        } catch (err) {
          toast(err.message, true);
        }
      });

      return el("li", {}, [
        el("span", {}, [
          cat.name,
          el("code", { text: `${cat.navLabel} · ${cat.slug}` }),
        ]),
        el("small", { text: `${count} artikel` }),
        editBtn,
        removeBtn,
      ]);
    }),
  );
}

$("#category-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("#cat-name").value.trim();
  const navLabel = $("#cat-nav").value.trim();
  if (!name || !navLabel) return;
  try {
    await api("/categories", { method: "POST", body: { name, navLabel } });
    $("#cat-name").value = "";
    $("#cat-nav").value = "";
    renderCategories();
    renderCategoryFilter();
    toast("Rubrik ditambahkan.");
  } catch (err) {
    toast(err.message, true);
  }
});

function renderTopics() {
  renderCategories();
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

/* ---------- Users, Roles & Authors (Super Admin) ---------- */

function applyRoleUi() {
  const badge = $("#auth-role-badge");
  if (badge) {
    badge.className = `badge role-badge badge-role-${currentRole}`;
    badge.textContent = ROLE_LABELS[currentRole] ?? currentRole;
  }
  const homepageBtn = document.querySelector('[data-tab="homepage"]');
  const topicsBtn = document.querySelector('[data-tab="topics"]');
  const usersBtn = $("#nav-users");

  if (homepageBtn) homepageBtn.hidden = !canEditGlobal();
  if (topicsBtn) topicsBtn.hidden = !canEditGlobal();
  if (usersBtn) usersBtn.hidden = cmsMode !== "supabase" || !isSuperAdmin();
}

async function fetchTeamUsers() {
  if (cmsMode !== "supabase" || !isSuperAdmin()) {
    teamUsers = [];
    return;
  }
  const { data, error } = await supabaseClient
    .from("admin_users")
    .select("user_id, email, display_name, role, is_active, created_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  teamUsers = data ?? [];
}

async function renderUsersPanel() {
  const tbody = $("#user-table-body");
  try {
    await fetchTeamUsers();
  } catch (err) {
    toast(err.message, true);
    return;
  }

  tbody.replaceChildren(
    ...teamUsers.map((user) => {
      const isSelf = currentUser && user.user_id === currentUser.id;
      const roleSelect = el("select", { ariaLabel: `Role ${user.email ?? user.user_id}` }, [
        el("option", { value: "contributor", text: "Kontributor" }),
        el("option", { value: "editor", text: "Editor" }),
        el("option", { value: "super_admin", text: "Super Admin" }),
      ]);
      roleSelect.value = user.role || "contributor";
      roleSelect.disabled = isSelf;
      roleSelect.addEventListener("change", async () => {
        const { error } = await supabaseClient
          .from("admin_users")
          .update({ role: roleSelect.value })
          .eq("user_id", user.user_id);
        if (error) {
          toast(error.message, true);
          renderUsersPanel();
          return;
        }
        toast(`Role ${user.email ?? "pengguna"} diubah menjadi ${ROLE_LABELS[roleSelect.value]}.`);
        renderUsersPanel();
      });

      const active = user.is_active !== false;
      const toggleBtn = el("button", {
        type: "button",
        className: "btn btn-small",
        text: active ? "Nonaktifkan" : "Aktifkan",
      });
      toggleBtn.disabled = isSelf;
      toggleBtn.addEventListener("click", async () => {
        const { error } = await supabaseClient
          .from("admin_users")
          .update({ is_active: !active })
          .eq("user_id", user.user_id);
        if (error) {
          toast(error.message, true);
          return;
        }
        toast(active ? "Pengguna dinonaktifkan." : "Pengguna diaktifkan.");
        renderUsersPanel();
      });

      const delBtn = el("button", {
        type: "button",
        className: "btn btn-small btn-danger",
        text: "Hapus",
      });
      delBtn.disabled = isSelf;
      delBtn.addEventListener("click", async () => {
        if (!window.confirm(`Hapus akses CMS untuk "${user.email ?? user.user_id}"?`)) return;
        const { error } = await supabaseClient
          .from("admin_users")
          .delete()
          .eq("user_id", user.user_id);
        if (error) {
          toast(error.message, true);
          return;
        }
        toast("Akses pengguna dihapus.");
        renderUsersPanel();
      });

      return el("tr", {}, [
        el("td", {}, [
          el("div", { className: "row-title", text: user.display_name || user.email || "Tanpa nama" }),
          el("div", { className: "row-sub", text: `${user.email ?? ""}${isSelf ? " (Anda)" : ""}` }),
        ]),
        el("td", {}, [roleSelect]),
        el("td", {}, [
          el("span", {
            className: `badge ${active ? "badge-published" : "badge-draft"}`,
            text: active ? "Aktif" : "Nonaktif",
          }),
        ]),
        el("td", {}, [el("div", { className: "user-actions" }, [toggleBtn, delBtn])]),
      ]);
    }),
  );
  $("#user-empty").hidden = teamUsers.length > 0;
  renderAuthorsList();
}

function renderAuthorsList() {
  const list = $("#author-list");
  if (!list) return;
  const usage = (slug) => state.articles.filter((article) => article.author === slug).length;
  list.replaceChildren(
    ...state.authors.map((author) => {
      const count = usage(author.slug);
      const remove = el("button", { type: "button", className: "btn btn-small btn-danger", text: "Hapus" });
      remove.disabled = count > 0 || cmsMode !== "supabase" || !isSuperAdmin();
      remove.addEventListener("click", async () => {
        if (!window.confirm(`Hapus penulis "${author.name}"?`)) return;
        const { error } = await supabaseClient.from("authors").delete().eq("slug", author.slug);
        if (error) {
          toast(error.message, true);
          return;
        }
        state = await fetchSupabaseState();
        renderAuthorsList();
        toast("Penulis dihapus.");
      });
      return el("li", {}, [
        el("span", {}, [author.name, el("code", { text: author.slug })]),
        el("small", { text: `${count} artikel` }),
        remove,
      ]);
    }),
  );
}

$("#user-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (cmsMode !== "supabase" || !isSuperAdmin()) return;
  const uid = $("#user-uid").value.trim();
  const displayName = $("#user-name").value.trim();
  const email = $("#user-email").value.trim();
  const role = $("#user-role").value;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uid)) {
    toast("Format User UID tidak valid. Salin UUID dari Supabase Authentication → Users.", true);
    return;
  }
  const { error } = await supabaseClient.from("admin_users").insert({
    user_id: uid,
    display_name: displayName,
    email,
    role,
    is_active: true,
  });
  if (error) {
    toast(error.message, true);
    return;
  }
  event.currentTarget.reset();
  toast("Pengguna berhasil didaftarkan.");
  renderUsersPanel();
});

$("#copy-user-sql").addEventListener("click", async () => {
  const email = $("#user-email").value.trim() || "EMAIL_PENGGUNA@DOMAIN.COM";
  const name = $("#user-name").value.trim() || "Nama Pengguna";
  const role = $("#user-role").value || "contributor";
  const sql = `insert into public.admin_users (user_id, email, display_name, role, is_active)\nselect id, email, '${name.replace(/'/g, "''")}', '${role}', true\nfrom auth.users where email = '${email.replace(/'/g, "''")}'\non conflict (user_id) do update set role = excluded.role, display_name = excluded.display_name, is_active = true;`;
  try {
    await navigator.clipboard.writeText(sql);
    toast("SQL bantu disalin ke clipboard.");
  } catch {
    window.prompt("Salin SQL bantu berikut:", sql);
  }
});

$("#author-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (cmsMode !== "supabase" || !isSuperAdmin()) return;
  const name = $("#author-name").value.trim();
  const bio = $("#author-bio").value.trim();
  const slug = slugify(name);
  if (!slug || !bio) return;
  const { error } = await supabaseClient.from("authors").insert({ slug, name, bio });
  if (error) {
    toast(error.message, true);
    return;
  }
  event.currentTarget.reset();
  state = await fetchSupabaseState();
  renderAuthorsList();
  toast("Penulis ditambahkan.");
});

/* ---------- Keyboard Shortcuts & Clickable Score Card ---------- */

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    if (!$("#panel-articles").hidden && !$("#article-form").hidden) {
      event.preventDefault();
      form.requestSubmit();
    }
  }
});

const scoreCardBtn = $("#score-card-btn");
if (scoreCardBtn) {
  const openSeoTab = () => {
    showEditorTab("seo");
    $("#seo-checks")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  scoreCardBtn.addEventListener("click", openSeoTab);
  scoreCardBtn.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openSeoTab();
    }
  });
}

/* ---------- Start & Auth ---------- */

function showLogin(message = "") {
  $("#admin-shell").hidden = true;
  $("#auth-screen").hidden = false;
  const errNode = $("#login-error");
  errNode.textContent = message;
  errNode.hidden = !message;
}

async function enterAdmin(user = null, role = "super_admin") {
  currentUser = user;
  currentRole = role;
  $("#auth-screen").hidden = true;
  $("#admin-shell").hidden = false;
  if (user) {
    $("#auth-info").hidden = false;
    $("#auth-email").textContent = user.email ?? user.id;
    $("#cms-mode-label").textContent = "Supabase Auth";
    $("#cms-mode-hint").textContent =
      "Terhubung langsung ke Supabase. Akses dibatasi sesuai role.";
  } else {
    $("#auth-info").hidden = true;
    $("#cms-mode-label").textContent = "Mode lokal";
    $("#cms-mode-hint").textContent =
      "Tanpa login. Hanya aktif saat npm run dev.";
  }
  applyRoleUi();
  state = await api("/state");
  renderCategoryFilter();
  showArticlesView("index");
}

async function verifyAndEnterSupabase(session) {
  if (!session?.user) {
    showLogin();
    return;
  }
  let { data: adminRow, error } = await supabaseClient
    .from("admin_users")
    .select("user_id, role, is_active")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (error && /role|is_active/i.test(error.message)) {
    const fallback = await supabaseClient
      .from("admin_users")
      .select("user_id")
      .eq("user_id", session.user.id)
      .maybeSingle();
    adminRow = fallback.data ? { ...fallback.data, role: "super_admin", is_active: true } : null;
    error = fallback.error;
  }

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
  if (adminRow.is_active === false) {
    await supabaseClient.auth.signOut();
    showLogin("Akun ini sedang dinonaktifkan oleh Super Admin.");
    return;
  }

  await enterAdmin(session.user, adminRow.role || "super_admin");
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
