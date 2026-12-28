import { redirectLegacyHash } from "./hash-redirect";

redirectLegacyHash();
window.addEventListener("hashchange", redirectLegacyHash);

const panel = document.getElementById("panel") as HTMLDialogElement | null;
const searchPanel = document.getElementById("search-panel");
const menuPanel = document.getElementById("menu-panel");
const searchField = document.getElementById("search-field") as HTMLInputElement | null;
const results = document.getElementById("results");
const searchEmpty = document.getElementById("search-empty");

function openPanel(mode: "search" | "menu"): void {
  if (!panel || !searchPanel || !menuPanel) return;
  searchPanel.hidden = mode !== "search";
  menuPanel.hidden = mode !== "menu";
  panel.showModal();
  if (mode === "search" && searchField) {
    searchField.focus();
    filterDialogResults(searchField.value);
  }
}

function filterDialogResults(query: string): void {
  if (!results) return;
  const needle = query.trim().toLowerCase();
  let visible = 0;
  results.querySelectorAll<HTMLElement>(".item").forEach((item) => {
    const haystack = item.dataset.search ?? "";
    const match = !needle || haystack.includes(needle);
    item.hidden = !match;
    if (match) visible += 1;
  });
  if (searchEmpty) searchEmpty.hidden = visible > 0;
}

document.getElementById("find")?.addEventListener("click", () => openPanel("search"));
document.getElementById("menu")?.addEventListener("click", () => openPanel("menu"));
document.getElementById("close")?.addEventListener("click", () => panel?.close());
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && panel?.open) panel.close();
});
panel?.addEventListener("click", (event) => {
  const target = event.target;
  if (target instanceof Element && target.closest("a")) panel.close();
});
searchField?.addEventListener("input", () => {
  filterDialogResults(searchField.value);
});

const pageSearch = document.getElementById("page-search") as HTMLInputElement | null;
const pageResults = document.getElementById("page-results");
const pageEmpty = document.getElementById("page-empty");
if (pageSearch && pageResults) {
  const params = new URLSearchParams(location.search);
  const initial = params.get("q") ?? "";
  pageSearch.value = initial;
  const filterPage = () => {
    const needle = pageSearch.value.trim().toLowerCase();
    let visible = 0;
    pageResults.querySelectorAll<HTMLElement>(".item").forEach((item) => {
      const haystack = item.dataset.search ?? "";
      const match = !needle || haystack.includes(needle);
      item.hidden = !match;
      if (match) visible += 1;
    });
    if (pageEmpty) pageEmpty.hidden = visible > 0;
    const url = new URL(location.href);
    if (needle) url.searchParams.set("q", pageSearch.value.trim());
    else url.searchParams.delete("q");
    history.replaceState({}, "", url);
  };
  pageSearch.addEventListener("input", filterPage);
  filterPage();
}
