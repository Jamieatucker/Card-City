#!/usr/bin/env node
/**
 * Restores the Vite entry `index.html` from `scripts/vite-index.html` and removes
 * repo-root PWA publish files that would shadow `public/` during `vite build`.
 * Needed because `pages:sync` publishes the production shell at repo root for GitHub Pages.
 */
import { copyFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanRootPwa } from "./pages-sync.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const template = join(root, "scripts", "vite-index.html");
const destination = join(root, "index.html");

if (!existsSync(template)) {
  console.error(`Missing Vite index template: ${template}`);
  process.exit(1);
}

cleanRootPwa(root);
copyFileSync(template, destination);
console.log("Restored Vite index.html and cleared root PWA publish files for build/dev");
