import { redirectLegacyHash } from "./hash-redirect";

redirectLegacyHash();
window.addEventListener("hashchange", redirectLegacyHash);

const panel = document.getElementById("panel") as HTMLDialogElement | null;

document.getElementById("menu")?.addEventListener("click", () => {
  if (!panel) return;
  panel.showModal();
  const firstLink = panel.querySelector<HTMLElement>("a");
  firstLink?.focus();
});
document.getElementById("close")?.addEventListener("click", () => panel?.close());
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && panel?.open) panel.close();
});
panel?.addEventListener("click", (event) => {
  const target = event.target;
  if (target instanceof Element && target.closest("a")) panel.close();
});

const pageSearch = document.getElementById("page-search") as HTMLInputElement | null;
const pageResults = document.getElementById("page-results");
const pageEmpty = document.getElementById("page-empty");
const pageCount = document.getElementById("page-count");
if (pageSearch && pageResults) {
  const params = new URLSearchParams(location.search);
  const initial = params.get("q") ?? "";
  pageSearch.value = initial;
  const items = [...pageResults.querySelectorAll<HTMLElement>(".item")];
  const filterPage = () => {
    const needle = pageSearch.value.trim().toLowerCase();
    let visible = 0;
    items.forEach((item) => {
      const haystack = item.dataset.search ?? "";
      const match = !needle || haystack.includes(needle);
      item.hidden = !match;
      if (match) visible += 1;
    });
    if (pageEmpty) pageEmpty.hidden = visible > 0;
    if (pageCount) {
      pageCount.textContent = needle
        ? `Menampilkan ${visible} hasil untuk "${pageSearch.value.trim()}"`
        : `Menampilkan ${visible} artikel terbit`;
    }
    const url = new URL(location.href);
    if (needle) url.searchParams.set("q", pageSearch.value.trim());
    else url.searchParams.delete("q");
    history.replaceState({}, "", url);
  };
  pageSearch.addEventListener("input", filterPage);
  filterPage();
}
