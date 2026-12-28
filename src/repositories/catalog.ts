import authorsJson from "../data/authors.json";
import categoriesJson from "../data/categories.json";
import topicsJson from "../data/topics.json";
import { authorSchema, categorySchema, topicSchema } from "../lib/schema";
import {
  mapAuthorRow,
  mapCategoryRow,
  mapTopicRow,
} from "../lib/map-supabase";
import type { Author, Category, Topic } from "../types/article";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

export interface Catalog {
  categories: Category[];
  authors: Author[];
  topics: Topic[];
}

export function loadLocalCatalog(): Catalog {
  return {
    categories: z.array(categorySchema).parse(categoriesJson),
    authors: z.array(authorSchema).parse(authorsJson),
    topics: z.array(topicSchema).parse(topicsJson),
  };
}

export async function loadSupabaseCatalog(
  client: SupabaseClient,
): Promise<Catalog> {
  const [categoriesResult, authorsResult, topicsResult] = await Promise.all([
    client
      .from("categories")
      .select("slug, name, nav_label, sort_order")
      .order("sort_order", { ascending: true }),
    client.from("authors").select("slug, name, bio").order("slug"),
    client
      .from("topics")
      .select("slug, label, sort_order")
      .order("sort_order", { ascending: true }),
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

  return {
    categories: (categoriesResult.data ?? []).map(mapCategoryRow),
    authors: (authorsResult.data ?? []).map(mapAuthorRow),
    topics: (topicsResult.data ?? []).map(mapTopicRow),
  };
}
