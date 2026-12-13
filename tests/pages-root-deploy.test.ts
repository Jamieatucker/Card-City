import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  assertDocsHasNoPwa,
  assertRootHasPwa,
  cleanDocsPwa,
  cleanRootPwa,
  copyDistToRoot,
  syncPages,
} from "../scripts/pages-sync.mjs";

const temps: string[] = [];

afterEach(() => {
  while (temps.length) {
    const dir = temps.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

function tempWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), "card-city-pages-"));
  temps.push(dir);
  const distDir = join(dir, "dist");
  const docsDir = join(dir, "docs");
  const rootDir = dir;
  mkdirSync(join(distDir, "assets"), { recursive: true });
  mkdirSync(join(distDir, "icons"), { recursive: true });
  mkdirSync(docsDir, { recursive: true });

  writeFileSync(
    join(distDir, "index.html"),
    `<!doctype html><html><head>
      <link rel="manifest" href="./manifest.json" />
      <script type="module" crossorigin src="./assets/index-test.js"></script>
    </head><body></body></html>`,
  );
  writeFileSync(
    join(distDir, "manifest.json"),
    JSON.stringify({ name: "Card City", start_url: "./", scope: "./", icons: [] }),
  );
  writeFileSync(join(distDir, "sw.js"), "/* workbox precache */");
  writeFileSync(join(distDir, "workbox-test.js"), "define([])");
  writeFileSync(join(distDir, "assets", "index-test.js"), "console.log('ok')");
  writeFileSync(join(distDir, "icons", "icon-192.png"), "png");
  writeFileSync(join(distDir, ".nojekyll"), "");

  // Stale docs/ PWA publish from the old /docs Pages source.
  writeFileSync(join(docsDir, "index.html"), "<html>old docs pwa</html>");
  writeFileSync(join(docsDir, "manifest.json"), "{}");
  writeFileSync(join(docsDir, "architecture.md"), "# architecture");
  mkdirSync(join(docsDir, "assets"), { recursive: true });
  writeFileSync(join(docsDir, "assets", "old.js"), "old");

  // Vite source index currently at root (pre-sync).
  writeFileSync(
    join(rootDir, "index.html"),
    `<!doctype html><script type="module" src="./src/main.tsx"></script>`,
  );

  return { rootDir, distDir, docsDir };
}

describe("pages root deploy", () => {
  it("copies dist PWA shell to repo root", () => {
    const { rootDir, distDir } = tempWorkspace();
    copyDistToRoot(distDir, rootDir);

    expect(existsSync(join(rootDir, "manifest.json"))).toBe(true);
    expect(existsSync(join(rootDir, "sw.js"))).toBe(true);
    expect(existsSync(join(rootDir, "workbox-test.js"))).toBe(true);
    expect(existsSync(join(rootDir, "assets", "index-test.js"))).toBe(true);
    expect(existsSync(join(rootDir, ".nojekyll"))).toBe(true);

    const html = readFileSync(join(rootDir, "index.html"), "utf8");
    expect(html).toContain("./assets/index-test.js");
    expect(html).not.toContain("./src/main.tsx");
    expect(() => assertRootHasPwa(rootDir)).not.toThrow();
  });

  it("removes PWA index/manifest from docs while keeping markdown", () => {
    const { docsDir } = tempWorkspace();
    cleanDocsPwa(docsDir);

    expect(existsSync(join(docsDir, "index.html"))).toBe(false);
    expect(existsSync(join(docsDir, "manifest.json"))).toBe(false);
    expect(existsSync(join(docsDir, "assets"))).toBe(false);
    expect(existsSync(join(docsDir, "architecture.md"))).toBe(true);
    expect(() => assertDocsHasNoPwa(docsDir)).not.toThrow();
  });

  it("syncPages publishes root and clears docs PWA artifacts", () => {
    const { rootDir, distDir, docsDir } = tempWorkspace();
    const result = syncPages({ rootDir, distDir, docsDir });

    expect(result.rootIndex).toBe(join(rootDir, "index.html"));
    expect(result.rootManifest).toBe(join(rootDir, "manifest.json"));
    expect(existsSync(join(rootDir, "manifest.json"))).toBe(true);
    expect(existsSync(join(docsDir, "index.html"))).toBe(false);
    expect(existsSync(join(docsDir, "manifest.json"))).toBe(false);
    expect(readFileSync(join(docsDir, "architecture.md"), "utf8")).toContain("architecture");
  });

  it("rejects a Vite source index left at root", () => {
    const { rootDir, distDir } = tempWorkspace();
    copyDistToRoot(distDir, rootDir);
    writeFileSync(join(rootDir, "index.html"), `<script type="module" src="./src/main.tsx"></script>`);
    expect(() => assertRootHasPwa(rootDir)).toThrow(/Vite source/);
  });

  it("keeps an existing root package.json when syncing assets", () => {
    const { rootDir, distDir, docsDir } = tempWorkspace();
    writeFileSync(join(rootDir, "package.json"), '{"name":"card-city"}');
    mkdirSync(join(rootDir, "src"), { recursive: true });
    writeFileSync(join(rootDir, "src", "main.tsx"), "export {}");

    syncPages({ rootDir, distDir, docsDir });

    expect(readFileSync(join(rootDir, "package.json"), "utf8")).toContain("card-city");
    expect(existsSync(join(rootDir, "src", "main.tsx"))).toBe(true);
  });

  it("clears published root PWA files so Vite will not fingerprint them", () => {
    const { rootDir, distDir, docsDir } = tempWorkspace();
    syncPages({ rootDir, distDir, docsDir });
    expect(existsSync(join(rootDir, "manifest.json"))).toBe(true);

    cleanRootPwa(rootDir);

    expect(existsSync(join(rootDir, "manifest.json"))).toBe(false);
    expect(existsSync(join(rootDir, "icons"))).toBe(false);
    expect(existsSync(join(rootDir, "assets"))).toBe(false);
    expect(existsSync(join(rootDir, "sw.js"))).toBe(false);
  });
});
