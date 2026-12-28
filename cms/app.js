const SEO_TITLE = { min: 30, max: 60 };
const SEO_DESC = { min: 120, max: 160 };
const SITE_URL = "revoltotomotif.com";

let state = null;
let currentId = null;
let savedSnapshot = "";
let homepageDraft = null;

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

async function api(path, options = {}) {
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

/* ---------- Start ---------- */

async function start() {
  try {
    state = await api("/state");
    loadArticle(state.articles.find((article) => article.featured)?.id ?? state.articles[0]?.id ?? null);
  } catch (err) {
    toast(err.message, true);
  }
}

start();
