#!/usr/bin/env node
/**
 * Restores the Vite entry `index.html` from `scripts/vite-index.html`.
 * Needed because `pages:sync` publishes the production index at repo root for GitHub Pages.
 */
import { copyFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const template = join(root, "scripts", "vite-index.html");
const destination = join(root, "index.html");

if (!existsSync(template)) {
  console.error(`Missing Vite index template: ${template}`);
  process.exit(1);
}

copyFileSync(template, destination);
console.log("Restored Vite index.html from scripts/vite-index.html");
