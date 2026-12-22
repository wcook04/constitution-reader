import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import site from "./package.json" with { type: "json" };
import { plainText } from "./scripts/plain_text.ts";

// The reader is a static page. `public/data` holds the text, the map and the notes, and is copied into
// `dist` unchanged. `plainText` writes the map as text, a guide for programs, and the licenses beside it.
export default defineConfig({
  base: "./",
  plugins: [react(), plainText(site.homepage)],
  build: { outDir: "dist", emptyOutDir: true, target: "es2022" },
  server: { host: "127.0.0.1", port: 5291, strictPort: true },
});
