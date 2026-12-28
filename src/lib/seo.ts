export function absoluteUrl(pathname: string, base: URL): string {
  return new URL(pathname, base).href;
}

export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
