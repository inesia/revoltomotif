import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import { revoltCms, revoltCmsBuild } from "./cms/server.mjs";

export default defineConfig({
  site: process.env.SITE_URL || "https://revoltomotif.revoltomotif.workers.dev",
  output: "static",
  trailingSlash: "always",
  outDir: "./build",
  build: {
    format: "directory",
  },
  integrations: [revoltCmsBuild()],
  redirects: {
    "/kategori/berita/": "/kategori/breaking-industry-shift/",
    "/kategori/analisis/": "/kategori/revolt-debate/",
    "/kategori/elektrik/": "/kategori/deep-dive-edukasi/",
    "/kategori/ulasan/": "/kategori/on-ground-first-look/",
    "/kategori/budaya/": "/kategori/revolt-debate/",
    "/kategori/drive-safely/": "/kategori/deep-dive-edukasi/",
    "/simpanan/": "/",
  },
  vite: {
    plugins: [tailwindcss(), revoltCms()],
  },
});
