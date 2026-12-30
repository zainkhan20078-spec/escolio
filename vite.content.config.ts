import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));

// Chrome runs content scripts as classic scripts, where `import` is a syntax error. This second
// pass bundles the content script into one self-contained file next to the main build.
export default defineConfig({
  publicDir: false,
  resolve: { alias: { "@": path.resolve(root, "src") } },
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: path.resolve(root, "src/contentScript.ts"),
      name: "EscolioContentScript",
      formats: ["iife"],
      fileName: () => "contentScript.js",
    },
  },
});
