import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outFile = join(root, "cms", "vendor", "editor.js");

mkdirSync(dirname(outFile), { recursive: true });

await build({
  entryPoints: [join(root, "cms", "editor-entry.mjs")],
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  outfile: outFile,
  legalComments: "none",
});

console.log(`Built ${outFile}`);
