/// <reference types="vitest/config" />
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { defineConfig, type Plugin } from "vite";

/** Fills the service worker with the list of built files so the shell works offline. No extra package needed. */
function precache(): Plugin {
  let outDir = "dist";
  return {
    name: "rb-precache",
    apply: "build",
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const full = join(dir, name);
          if (statSync(full).isDirectory()) walk(full);
          else files.push("/" + relative(outDir, full).split("\\").join("/"));
        }
      };
      walk(outDir);
      const keep = files.filter(
        (f) =>
          !/\/(sw\.js|.*\.map)$/.test(f) &&
          /\.(html|js|css|svg|png|webmanifest|woff2)$/.test(f) &&
          !/latin-ext|cyrillic|vietnamese/.test(f) &&
          !/\/icon-maskable\.svg$/.test(f) &&
          !/MapView-/.test(f), // the map engine is large; fetch it only when someone opens the map
      );
      // Paths are relative so the app works from the site root (Amplify) or a sub-path (GitHub Pages).
      const list = ["./", ...keep.map((f) => f.replace(/^\//, ""))];
      const hash = createHash("sha1").update(keep.map((f) => f + statSync(join(outDir, f)).size).join()).digest("hex").slice(0, 10);
      const swPath = join(outDir, "sw.js");
      const src = readFileSync(swPath, "utf8")
        .replace("/*__PRECACHE__*/ [\"./\"]", JSON.stringify(list))
        .replace("__VERSION__", hash);
      writeFileSync(swPath, src);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  plugins: [precache()],
  build: { chunkSizeWarningLimit: 1100 },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
