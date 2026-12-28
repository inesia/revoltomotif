function readEnv(name: "SUPABASE_URL" | "SUPABASE_ANON_KEY"): string | undefined {
  const fromMeta = import.meta.env[name];
  if (typeof fromMeta === "string" && fromMeta.trim()) {
    return fromMeta.trim();
  }

  const fromProcess = process.env[name];
  if (typeof fromProcess === "string" && fromProcess.trim()) {
    return fromProcess.trim();
  }

  return undefined;
}

export function getSupabaseConfig():
  | { url: string; anonKey: string }
  | null {
  const url = readEnv("SUPABASE_URL");
  const anonKey = readEnv("SUPABASE_ANON_KEY");
  if (!url || !anonKey) return null;
  return { url, anonKey };
}
