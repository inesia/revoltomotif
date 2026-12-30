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
    homepage: siteConfig.homepage,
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
        .select("featured_id, latest_ids, drive_safely_id")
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

  const hp = !homepageResult.error ? homepageResult.data : null;
  const homepage: HomepageConfig = hp
    ? {
        featuredId: hp.featured_id || siteConfig.homepage.featuredId,
        latestIds: Array.isArray(hp.latest_ids)
          ? hp.latest_ids.filter((id: unknown): id is string => typeof id === "string")
          : siteConfig.homepage.latestIds,
        driveSafelyId: hp.drive_safely_id || siteConfig.homepage.driveSafelyId,
      }
    : siteConfig.homepage;

  return {
    categories: (categoriesResult.data ?? []).map(mapCategoryRow),
    authors: (authorsResult.data ?? []).map(mapAuthorRow),
    topics: (topicsResult.data ?? []).map(mapTopicRow),
    homepage,
  };
}
