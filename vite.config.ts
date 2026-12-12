import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const here = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));
const dir = path.dirname(fileURLToPath(import.meta.url));

/* The entry document is app.html, not index.html — no file in this repo is
   named "index". A static host still needs the built page to be index.html
   to answer the site root, so the built file is renamed on the way out.
   That rename happens inside dist/, which is generated at deploy time and
   never committed. */
const emitIndex = {
  name: "emit-index-html",
  closeBundle() {
    const from = path.join(dir, "dist", "app.html");
    const to = path.join(dir, "dist", "index.html");
    if (fs.existsSync(from)) fs.renameSync(from, to);
  },
};

export default defineConfig({
  base: "./",
  plugins: [react(), emitIndex],
  resolve: {
    alias: [
      /* The registered ThreeUI component is kept byte-for-byte as published,
         so the folder-shaped specifiers inside it are mapped here rather
         than rewritten in that file. */
      { find: "../yosemite-sunset/YosemiteSunsetScene", replacement: here("./YosemiteSunsetScene.tsx") },
      { find: "../presidio-sunset/PresidioSunsetScene", replacement: here("./PresidioSunsetScene.tsx") },
      { find: "../lake-louise/LakeLouiseScene", replacement: here("./LakeLouiseScene.tsx") },
      { find: "@designcodeio/threeui/style.css", replacement: here("./threeui.css") },
      { find: "@designcodeio/threeui", replacement: here("./shaders.ts") },
    ],
  },
  build: {
    rollupOptions: {
      input: here("./app.html"),
      output: { inlineDynamicImports: true },
    },
    chunkSizeWarningLimit: 2000,
  },
  server: { host: "127.0.0.1", port: 5173 },
});
