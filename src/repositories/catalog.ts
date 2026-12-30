import authorsJson from "../data/authors.json";
import categoriesJson from "../data/categories.json";
import topicsJson from "../data/topics.json";
import { siteConfig } from "../config/site";
import { authorSchema, categorySchema, topicSchema } from "../lib/schema";
import {
  mapAuthorRow,
  mapCategoryRow,
  mapTopicRow,
} from "../lib/map-supabase";
import type { Author, Category, Topic } from "../types/article";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

export interface HomepageConfig {
  featuredId: string;
  latestIds: readonly string[];
  driveSafelyId: string;
  siteTagline?: string;
}

export interface Catalog {
  categories: Category[];
  authors: Author[];
  topics: Topic[];
  homepage?: HomepageConfig;
}

export function loadLocalCatalog(): Catalog {
  return {
    categories: z.array(categorySchema).parse(categoriesJson),
    authors: z.array(authorSchema).parse(authorsJson),
    topics: z.array(topicSchema).parse(topicsJson),
    homepage: {
      ...siteConfig.homepage,
      siteTagline:
        "siteTagline" in siteConfig.homepage &&
        typeof siteConfig.homepage.siteTagline === "string"
          ? siteConfig.homepage.siteTagline
          : siteConfig.tagline,
    },
  };
}

export async function loadSupabaseCatalog(
  client: SupabaseClient,
): Promise<Catalog> {
  const [categoriesResult, authorsResult, topicsResult, homepageResult] =
    await Promise.all([
      client
        .from("categories")
        .select("slug, name, nav_label, sort_order")
        .order("sort_order", { ascending: true }),
      client.from("authors").select("slug, name, bio").order("slug"),
      client
        .from("topics")
        .select("slug, label, sort_order")
        .order("sort_order", { ascending: true }),
      client
        .from("homepage_settings")
        .select("featured_id, latest_ids, drive_safely_id, site_tagline")
        .eq("id", "default")
        .maybeSingle(),
    ]);

  if (categoriesResult.error) {
    throw new Error(
      `Gagal membaca rubrik dari Supabase: ${categoriesResult.error.message}`,
    );
  }
  if (authorsResult.error) {
    throw new Error(
      `Gagal membaca penulis dari Supabase: ${authorsResult.error.message}`,
    );
  }
  if (topicsResult.error) {
    throw new Error(
      `Gagal membaca topik dari Supabase: ${topicsResult.error.message}`,
    );
  }

  let hpData: Record<string, unknown> | null =
    !homepageResult.error ? (homepageResult.data as Record<string, unknown> | null) : null;

  if (homepageResult.error && /site_tagline/i.test(homepageResult.error.message)) {
    const fallback = await client
      .from("homepage_settings")
      .select("featured_id, latest_ids, drive_safely_id")
      .eq("id", "default")
      .maybeSingle();
    hpData = !fallback.error ? (fallback.data as Record<string, unknown> | null) : null;
  }

  const homepage: HomepageConfig = hpData
    ? {
        featuredId:
          typeof hpData.featured_id === "string" && hpData.featured_id
            ? hpData.featured_id
            : siteConfig.homepage.featuredId,
        latestIds: Array.isArray(hpData.latest_ids)
          ? hpData.latest_ids.filter((id: unknown): id is string => typeof id === "string")
          : siteConfig.homepage.latestIds,
        driveSafelyId:
          typeof hpData.drive_safely_id === "string" && hpData.drive_safely_id
            ? hpData.drive_safely_id
            : siteConfig.homepage.driveSafelyId,
        siteTagline:
          typeof hpData.site_tagline === "string" && hpData.site_tagline.trim()
            ? hpData.site_tagline.trim()
            : siteConfig.tagline,
      }
    : { ...siteConfig.homepage, siteTagline: siteConfig.tagline };

  return {
    categories: (categoriesResult.data ?? []).map(mapCategoryRow),
    authors: (authorsResult.data ?? []).map(mapAuthorRow),
    topics: (topicsResult.data ?? []).map(mapTopicRow),
    homepage,
  };
}
