const $ = (id) => document.getElementById(id);
const categories = [
  "Beranda",
  "Berita",
  "Analisis",
  "Elektrik",
  "Ulasan",
  "Budaya",
  "Drive Safely",
];
const legacyIds = {
  0: "skyline-r34",
  1: "livina",
  2: "omoda-o4",
  3: "honda-diler",
  4: "fuso",
  5: "chery-byd",
  6: "mg-malang",
  7: "dashcam",
};
const navigation = categories
  .map(
    (c, i) =>
      '<a href="#' +
      (i ? "kategori/" + encodeURIComponent(c) : "home") +
      '">' +
      c +
      "</a>",
  )
  .join("");
$("nav").innerHTML = navigation;
$("tags").innerHTML = ["Skyline R34", "Honda", "Livina", "Omoda", "BYD", "Fuso"]
  .map((t) => '<a href="#topik/' + encodeURIComponent(t) + '">#' + t + "</a>")
  .join("");

function canonId(id) {
  return Object.prototype.hasOwnProperty.call(legacyIds, id)
    ? legacyIds[id]
    : id;
}
function storyByKey(key) {
  if (storyById[key]) return storyById[key];
  if (/^\d+$/.test(key) && legacyIds[key]) return storyById[legacyIds[key]];
  return null;
}

let marks = new Set();
try {
  marks = new Set(
    JSON.parse(localStorage.getItem("revolt.saved") || "[]").map(canonId),
  );
} catch {}

function pic(s) {
  return (
    '<img class="photo ' +
    (s.kind === "manga" ? "sky" : "ig") +
    '" src="' +
    s.cover +
    '" alt="">'
  );
}
function list(items) {
  return (
    items
      .map(
        (s) =>
          '<a class="item" href="#baca/' +
          s.id +
          '">' +
          pic(s) +
          "<div><small>" +
          s.category +
          "</small><h3>" +
          s.title +
          "</h3></div></a>",
      )
      .join("") ||
    '<p>Belum ada artikel. Coba topik lain atau kembali ke <a href="#home"><u>beranda</u></a>.</p>'
  );
}
function match(t) {
  return stories.filter((s) =>
    [s.title, s.category, ...s.body]
      .join(" ")
      .toLowerCase()
      .includes(t.trim().toLowerCase()),
  );
}
function home() {
  const lead = storyById["skyline-r34"];
  const latest = ["livina", "omoda-o4", "honda-diler", "fuso"].map(
    (id) => storyById[id],
  );
  const ig = ["fuso", "omoda-o4", "dashcam", "mg-malang", "livina"].map(
    (id) => storyById[id],
  );
  return (
    '<div class="grid"><a class="feature" href="#baca/' +
    lead.id +
    '">' +
    pic(lead) +
    '<div class="by"><em>SOROTAN</em> BUDAYA &nbsp; / &nbsp; REDAKSI REVOLT</div><h1>Kenapa kita masih terobsesi dengan <span>Skyline R34?</span></h1><p>' +
    lead.body[0] +
    '</p></a><aside><h2>Terkini <i></i></h2>' +
    list(latest) +
    '<a class="more" href="#semua">Semua artikel <b>↗</b></a></aside></div><section><h2>Dari Instagram <i></i></h2><div class="rail">' +
    ig
      .map(
        (s) =>
          '<a href="#baca/' + s.id + '">' + pic(s) + "<h3>" + s.title + "</h3></a>",
      )
      .join("") +
    '</div></section><a class="safe" href="#baca/dashcam">Drive Safely Movement <span>↗</span></a>'
  );
}
function articleView(s) {
  const related = stories.filter((x) => x.id !== s.id).slice(0, 2);
  const cover =
    '<figure class="cover">' +
    pic(s) +
    (s.kind === "ig" ? "<figcaption>Sampul Instagram</figcaption>" : "") +
    "</figure>";
  const copy =
    '<div class="by"><em>' +
    s.category +
    "</em> NASKAH CONTOH</div><h1>" +
    s.title +
    '</h1><button id="save"></button>' +
    s.body.map((p) => "<p>" + p + "</p>").join("");
  return (
    '<article class="' +
    (s.kind === "ig" ? "story ig-story" : "story") +
    '"><a href="#home">← Beranda</a>' +
    (s.kind === "ig"
      ? '<div class="story-layout">' + cover + "<div>" + copy + "</div></div>"
      : '<div class="by"><em>' +
        s.category +
        "</em> NASKAH CONTOH</div><h1>" +
        s.title +
        "</h1>" +
        cover +
        '<button id="save"></button>' +
        s.body.map((p) => "<p>" + p + "</p>").join("")) +
    "<h2>Baca juga</h2>" +
    list(related) +
    "</article>"
  );
}
function render() {
  $("panel").close();
  let [route, key] = location.hash.slice(1).split("/");
  try {
    key = decodeURIComponent(key || "");
  } catch {
    key = "";
  }
  for (let a of $("nav").children)
    a.classList.toggle(
      "active",
      a.textContent ===
        (route === "kategori"
          ? key
          : !route || route === "home"
            ? "Beranda"
            : ""),
    );
  let s = storyByKey(key),
    html;
  if (route === "baca" && s) html = articleView(s);
  else if (["kategori", "semua", "topik", "simpan"].includes(route)) {
    let data =
      route === "topik"
        ? match(key)
        : route === "kategori"
          ? stories.filter((s) => s.category === key)
          : route === "simpan"
            ? stories.filter((s) => marks.has(s.id))
            : stories;
    html =
      '<article><a href="#home">← Beranda</a><h2 id="heading"></h2>' +
      list(data) +
      "</article>";
  } else html = home();
  $("page").innerHTML = html;
  if ($("heading"))
    $("heading").textContent =
      route === "simpan"
        ? "Simpanan"
        : route === "semua"
          ? "Semua artikel"
          : key;
  const hero = document.querySelector("article.story .cover img");
  if (hero && s) hero.alt = s.title;
  if ($("save")) {
    const update = () =>
      ($("save").textContent = marks.has(s.id)
        ? "✓ Tersimpan · Hapus"
        : "＋ Simpan artikel");
    update();
    $("save").onclick = () => {
      if (marks.has(s.id)) marks.delete(s.id);
      else marks.add(s.id);
      try {
        localStorage.setItem("revolt.saved", JSON.stringify([...marks]));
      } catch {}
      update();
    };
  }
  window.scrollTo(0, 0);
}
function openPanel(search) {
  $("inside").innerHTML = search
    ? '<h2>Cari artikel</h2><input type="search" aria-label="Kata kunci" placeholder="Cari merek atau topik…"><div id="results"></div>'
    : "<h2>Menu</h2>" + navigation + '<a href="#simpan">Simpanan</a>';
  $("panel").showModal();
  if (search) {
    let field = document.querySelector("input");
    field.focus();
    field.oninput = () => ($("results").innerHTML = list(match(field.value)));
    field.oninput();
  }
}
$("find").onclick = () => openPanel(true);
$("menu").onclick = () => openPanel(false);
$("saved").onclick = () => (location.hash = "simpan");
$("close").onclick = () => $("panel").close();
$("panel").onclick = (e) => {
  if (e.target.closest("a")) $("panel").close();
};
window.onhashchange = render;
render();
