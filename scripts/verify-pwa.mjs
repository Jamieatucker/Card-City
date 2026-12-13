#!/usr/bin/env node
/**
 * Post-build guard for Card-City GitHub Pages root hosting.
 * Fails if the service worker, relative asset URLs, or manifest scope are missing.
 *
 * With `--published`, also asserts the repo-root publish layout (and that docs/ has no PWA shell).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertDocsHasNoPwa, assertRootHasPwa } from "./pages-sync.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const errors = [];
const checkPublished = process.argv.includes("--published");

function fail(message) {
  errors.push(message);
}

function mustExist(relative) {
  const path = join(dist, relative);
  if (!existsSync(path)) fail(`Missing ${relative}`);
  return path;
}

if (!existsSync(dist)) {
  console.error("dist/ is missing. Run npm run build first.");
  process.exit(1);
}

mustExist("sw.js");
mustExist("manifest.json");
mustExist("index.html");
mustExist("icons/icon-192.svg");
mustExist("icons/icon-512.svg");
mustExist("icons/icon-180.png");
mustExist("icons/icon-192.png");
mustExist("icons/icon-512.png");
mustExist("icons/icon-192-maskable.png");
mustExist("icons/icon-512-maskable.png");

const indexHtml = readFileSync(join(dist, "index.html"), "utf8");
if (!indexHtml.includes('href="./manifest.json"')) {
  fail('index.html must link manifest with href="./manifest.json"');
}
if (!indexHtml.includes('rel="apple-touch-icon"') || !indexHtml.includes("icon-180.png")) {
  fail("index.html must include apple-touch-icon pointing at icon-180.png");
}
if (!indexHtml.includes('register("./sw.js")') && !indexHtml.includes("register('./sw.js')")) {
  fail('index.html must register("./sw.js")');
}

const absoluteAsset = indexHtml.match(/(?:src|href)=["']\/(?!\.)[^"']+/g);
if (absoluteAsset) {
  fail(`index.html has root-absolute asset URLs (break on GitHub Pages subdirs): ${absoluteAsset.join(", ")}`);
}

const relativeAssets = [...indexHtml.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+)["']/g)].map((m) => m[1]);
if (relativeAssets.length < 1) {
  fail("index.html must reference bundled assets with ./assets/… relative paths");
}

const manifest = JSON.parse(readFileSync(join(dist, "manifest.json"), "utf8"));
if (manifest.start_url !== "./") fail(`manifest start_url must be "./" (got ${JSON.stringify(manifest.start_url)})`);
if (manifest.scope !== "./") fail(`manifest scope must be "./" (got ${JSON.stringify(manifest.scope)})`);
const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
const hasAny = icons.some((icon) => String(icon.purpose || "any").includes("any") && String(icon.src).includes("icon-512.png"));
const hasMaskable = icons.some(
  (icon) => String(icon.purpose || "").includes("maskable") && String(icon.src).includes("maskable.png"),
);
if (!hasAny) fail('manifest must list purpose "any" icons (icon-512.png)');
if (!hasMaskable) fail('manifest must list purpose "maskable" icons with safe-zone padding (*-maskable.png)');

const sw = readFileSync(join(dist, "sw.js"), "utf8");
if (!sw.includes("precache") && !sw.includes("workbox") && !sw.includes("Precache")) {
  fail("sw.js does not look like a Workbox precache worker");
}

if (checkPublished) {
  try {
    assertRootHasPwa(root);
    assertDocsHasNoPwa(join(root, "docs"));
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}

if (errors.length) {
  console.error("PWA verify failed:");
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}

console.log("PWA verify passed:");
console.log(" - dist/sw.js");
console.log(" - relative ./assets URLs");
console.log(' - manifest start_url/scope "./"');
console.log(" - apple-touch + any/maskable icons present");
if (checkPublished) {
  console.log(" - repo-root PWA publish layout");
  console.log(" - docs/ has no PWA index/manifest shell");
}
