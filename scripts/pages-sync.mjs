#!/usr/bin/env node
/**
 * Publishes the Vite `dist/` PWA to the repo root for GitHub Pages (`main` / `/`).
 * Leaves `docs/` as documentation only (no index.html / manifest.json / assets shell).
 */
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Build output files/dirs that belong at the GitHub Pages site root. */
export const PWA_ROOT_ENTRIES = [
  "index.html",
  "manifest.json",
  "sw.js",
  "assets",
  "icons",
  ".nojekyll",
];

/** PWA artifacts that must not remain under docs/ after a root deploy. */
export const DOCS_PWA_ENTRIES = [
  "index.html",
  "manifest.json",
  "sw.js",
  "assets",
  "icons",
  ".nojekyll",
];

export function listWorkboxFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => /^workbox-.*\.js$/.test(name));
}

export function removeEntry(baseDir, name) {
  const target = join(baseDir, name);
  if (!existsSync(target)) return;
  rmSync(target, { recursive: true, force: true });
}

export function cleanDocsPwa(docsDir) {
  for (const name of DOCS_PWA_ENTRIES) {
    removeEntry(docsDir, name);
  }
  for (const name of listWorkboxFiles(docsDir)) {
    removeEntry(docsDir, name);
  }
}

export function cleanRootPwa(rootDir) {
  for (const name of PWA_ROOT_ENTRIES) {
    removeEntry(rootDir, name);
  }
  for (const name of listWorkboxFiles(rootDir)) {
    removeEntry(rootDir, name);
  }
}

export function copyDistToRoot(distDir, rootDir) {
  if (!existsSync(distDir)) {
    throw new Error(`dist/ is missing at ${distDir}. Run npm run build first.`);
  }

  const required = ["index.html", "manifest.json", "sw.js", "assets", "icons"];
  for (const name of required) {
    if (!existsSync(join(distDir, name))) {
      throw new Error(`dist/ is missing required PWA entry: ${name}`);
    }
  }

  cleanRootPwa(rootDir);

  for (const name of required) {
    cpSync(join(distDir, name), join(rootDir, name), { recursive: true });
  }

  for (const name of listWorkboxFiles(distDir)) {
    cpSync(join(distDir, name), join(rootDir, name));
  }

  writeFileSync(join(rootDir, ".nojekyll"), "");
}

export function assertDocsHasNoPwa(docsDir) {
  const leftovers = [];
  for (const name of DOCS_PWA_ENTRIES) {
    if (existsSync(join(docsDir, name))) leftovers.push(name);
  }
  leftovers.push(...listWorkboxFiles(docsDir));
  if (leftovers.length) {
    throw new Error(`docs/ still has PWA deploy files: ${leftovers.join(", ")}`);
  }
}

export function assertRootHasPwa(rootDir) {
  const missing = [];
  for (const name of ["index.html", "manifest.json", "sw.js", "assets", "icons", ".nojekyll"]) {
    if (!existsSync(join(rootDir, name))) missing.push(name);
  }
  if (listWorkboxFiles(rootDir).length < 1) missing.push("workbox-*.js");
  if (missing.length) {
    throw new Error(`repo root is missing PWA deploy files: ${missing.join(", ")}`);
  }

  const html = readFileSync(join(rootDir, "index.html"), "utf8");
  if (html.includes("./src/main.tsx")) {
    throw new Error("root index.html still looks like the Vite source entry (src/main.tsx)");
  }
  if (!html.includes('href="./manifest.json"')) {
    throw new Error('root index.html must link href="./manifest.json"');
  }
  if (!html.includes("./assets/")) {
    throw new Error("root index.html must reference bundled ./assets/… files");
  }

  const manifest = JSON.parse(readFileSync(join(rootDir, "manifest.json"), "utf8"));
  if (manifest.start_url !== "./" || manifest.scope !== "./") {
    throw new Error('root manifest.json must use start_url/scope "./"');
  }
}

export function syncPages({
  rootDir = root,
  distDir = join(root, "dist"),
  docsDir = join(root, "docs"),
} = {}) {
  copyDistToRoot(distDir, rootDir);
  cleanDocsPwa(docsDir);
  assertRootHasPwa(rootDir);
  assertDocsHasNoPwa(docsDir);
  return {
    rootIndex: join(rootDir, "index.html"),
    rootManifest: join(rootDir, "manifest.json"),
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    const result = syncPages();
    console.log("pages:sync published PWA to repo root for GitHub Pages (/):");
    console.log(` - ${result.rootIndex}`);
    console.log(` - ${result.rootManifest}`);
    console.log(" - docs/ cleared of PWA deploy artifacts (markdown docs kept)");
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
