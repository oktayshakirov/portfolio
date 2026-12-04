#!/usr/bin/env node
// Writes the project cards and the app and website counts from
// data/projects.json into index.html, so search engines and visitors without
// JavaScript can read them. Run it after editing a project:
//
//   node scripts/build-projects.mjs
//
// The site itself still has no build step: the output is committed like any
// other page. Needs Node 22.7 or newer.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  generateCurrentlyBuildingHTML,
  generateProjectHTML,
} from "../assets/js/modules/render.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const INDEX = join(ROOT, "index.html");
const projects = JSON.parse(readFileSync(join(ROOT, "data/projects.json"), "utf8"));

/** Replace what is between <!-- name:start ... --> and <!-- name:end --> */
function fill(html, name, cards) {
  const block = new RegExp(`(<!-- ${name}:start[^>]*-->)[\\s\\S]*?([ \\t]*<!-- ${name}:end -->)`);
  if (!block.test(html)) throw new Error(`Markers for "${name}" not found`);
  // Drop the blank lines and trailing spaces the card templates leave behind
  const lines = cards.join("\n").split("\n").map((l) => l.trimEnd()).filter(Boolean);
  return html.replace(block, (_, start, end) => [start, ...lines, end].join("\n"));
}

let html = readFileSync(INDEX, "utf8");
html = fill(html, "building", projects.filter((p) => p.currentlyBuilding).map(generateCurrentlyBuildingHTML));
html = fill(html, "projects", projects.filter((p) => !p.currentlyBuilding).map(generateProjectHTML));

// Every project with a working preview link, except this portfolio itself
const counts = {
  apps: projects.filter(({ links }) => links?.ios || links?.android).length,
  websites: projects.filter(({ links }) => links?.preview && links.preview !== "/").length,
};
for (const [key, count] of Object.entries(counts)) {
  html = html.replace(new RegExp(`(data-highlight="${key}">)[^<]*`), `$1${count}`);
}

writeFileSync(INDEX, html);
console.log(`Wrote ${projects.length} project cards to index.html.`);
