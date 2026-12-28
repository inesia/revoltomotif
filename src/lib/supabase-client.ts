import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./env";

let client: SupabaseClient | undefined;

export function createSupabaseServerClient(): SupabaseClient {
  if (client) return client;

  const config = getSupabaseConfig();
  if (!config) {
    throw new Error(
      "SUPABASE_URL dan SUPABASE_ANON_KEY harus diisi untuk memakai repositori Supabase.",
    );
  }

  client = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return client;
}
