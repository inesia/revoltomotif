import {
  legacyCategoryNames,
  legacyNumericIds,
  legacyTopicLabels,
} from "../config/site";
import { slugify } from "../lib/slug";

const knownArticleIds = new Set(Object.values(legacyNumericIds));

function articlePath(key: string): string | null {
  const id = legacyNumericIds[key] ?? key;
  if (!id || !knownArticleIds.has(id)) return null;
  return `/artikel/${id}/`;
}

export function redirectLegacyHash(): void {
  const hash = location.hash.replace(/^#/, "");
  if (!hash) return;

  const [route, rawKey = ""] = hash.split("/");
  let key = rawKey;
  try {
    key = decodeURIComponent(rawKey);
  } catch {
    key = rawKey;
  }

  let target: string | null = null;
  if (!route || route === "home") target = "/";
  else if (route === "baca") target = articlePath(key) ?? "/";
  else if (route === "semua") target = "/artikel/";
  else if (route === "simpan") target = "/";
  else if (route === "kategori") {
    const slug = legacyCategoryNames[key] ?? slugify(key);
    target = slug ? `/kategori/${slug}/` : null;
  } else if (route === "topik") {
    const slug = legacyTopicLabels[key] ?? slugify(key);
    target = slug ? `/topik/${slug}/` : null;
  }

  if (target) location.replace(target);
}
