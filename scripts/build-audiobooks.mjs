#!/usr/bin/env node
// Builds the /audiobooks page from data/audiobooks.json: one static page with
// every book, its cover and its store links, so search engines can read it
// without running JavaScript. Run it after editing a book:
//
//   node scripts/build-audiobooks.mjs
//
// Writes audiobooks/index.html and the audiobooks block in sitemap.xml. The
// output is committed like any other page.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://oktayshakirov.com";
const URL = `${SITE}/audiobooks/`;
const AUTHOR = { "@type": "Person", name: "Oktay Shakirov", url: `${SITE}/` };

const books = JSON.parse(readFileSync(join(ROOT, "data/audiobooks.json"), "utf8"));

const esc = (s = "") => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const ld = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

// Covers are stored relative to the site root ("./assets/..."); the page is one folder down.
const coverPath = (cover) => cover.replace(/^\.\//, "");

const STORES = [
  { key: "spotify", name: "Spotify", icon: "musical-notes" },
  { key: "googlePlay", name: "Google Play", icon: "logo-google-playstore" },
];

const storesOf = (book) => STORES
  .filter(({ key }) => book.links?.[key])
  .map((store) => ({ ...store, url: book.links[store.key] }));

const minutes = (runtime) => Number.parseInt(runtime, 10);

const count = books.length;
const title = "Audiobooks by Oktay Shakirov";
const description = `${count} short audiobooks I wrote and produced, about an hour each. `
  + "Each one turns a complex subject into a clear, easy listen. On Spotify and Google Play.";
const image = `${SITE}/assets/images/og-image.jpg`;

function card(book, i) {
  const stores = storesOf(book);
  const cover = `<img src="../${esc(coverPath(book.cover))}" alt="" width="400" height="400"${i > 1 ? ' loading="lazy"' : ""}>`;
  const coverHTML = stores.length
    ? `<a class="book-cover" href="${esc(stores[0].url)}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">${cover}</a>`
    : `<div class="book-cover">${cover}</div>`;
  const links = stores.map(({ url, name, icon }) => `
            <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Listen to ${esc(book.title)} on ${name}"><ion-icon name="${icon}" aria-hidden="true"></ion-icon> ${name}</a>`).join("");

  return `        <li class="book-item content-card">
          ${coverHTML}
          <div class="book-text">
            <h2 class="book-title">${esc(book.title)}</h2>
            <p class="book-subtitle">${esc(book.subtitle)}</p>
            <div class="prompt-meta">
              <span class="prompt-tag">${esc(book.topic)}</span>
              <span>${esc(book.runtime)}</span>
            </div>
          </div>
          <div class="book-stores">${links}
          </div>
        </li>`;
}

function catalogue() {
  const data = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    url: URL,
    author: AUTHOR,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: books.map((b, i) => {
        const stores = storesOf(b);
        return {
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Audiobook",
            name: `${b.title}: ${b.subtitle}`,
            author: AUTHOR,
            image: `${SITE}/${coverPath(b.cover)}`,
            ...(minutes(b.runtime) ? { duration: `PT${minutes(b.runtime)}M` } : {}),
            ...(stores.length ? { url: stores[0].url, sameAs: stores.map((s) => s.url) } : {}),
          },
        };
      }),
    },
  };

  return `<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#276aa5">
  <meta name="author" content="Oktay Shakirov">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${URL}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Oktay Shakirov">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${image}">
  <meta property="og:url" content="${URL}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:creator" content="@oktayshakirov">
  <link rel="icon" href="../assets/images/logo.ico" sizes="16x16 32x32 48x48">
  <link rel="apple-touch-icon" href="../assets/images/apple-touch-icon.png">
  <link rel="stylesheet" href="../assets/css/style.css">
  <link rel="stylesheet" href="../assets/css/prompts.css">
  <link rel="stylesheet" href="../assets/css/audiobooks.css">
  <link rel="preload" href="../assets/fonts/poppins-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../assets/fonts/poppins-600.woff2" as="font" type="font/woff2" crossorigin>
  ${ld(data)}
</head>

<body>
  <main class="prompts-page">
    <article class="active">
      <nav class="prompt-topbar" aria-label="Breadcrumb">
        <a class="prompt-back" href="../">My portfolio</a>
      </nav>
      <header>
        <h1 class="h2 article-title">Audiobooks</h1>
      </header>
      <section class="prompts-intro">
        <p>Short audiobooks I wrote and produced. Each one turns a complex subject into a clear,
          easy listen of about an hour that you can follow on a walk, a commute or at the gym.</p>
      </section>
      <ul class="book-list">
${books.map(card).join("\n")}
      </ul>
      <p class="prompts-foot">New audiobooks are added here as they come out.</p>
    </article>
  </main>
  <script type="module" src="../assets/js/audiobooks.js"></script>
  <script type="module" src="../assets/vendor/ionicons/ionicons.esm.js"></script>
</body>

</html>
`;
}

function sitemap() {
  const path = join(ROOT, "sitemap.xml");
  const xml = readFileSync(path, "utf8");
  const start = "<!-- audiobooks:start -->", end = "<!-- audiobooks:end -->";
  if (!xml.includes(start)) throw new Error("sitemap.xml has no audiobooks markers");
  const today = new Date().toISOString().slice(0, 10);
  const block = `  <url>\n    <loc>${URL}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`;
  writeFileSync(path, xml.replace(new RegExp(`${start}[\\s\\S]*${end}`), `${start}\n${block}\n  ${end}`));
}

mkdirSync(join(ROOT, "audiobooks"), { recursive: true });
writeFileSync(join(ROOT, "audiobooks/index.html"), catalogue());
sitemap();
console.log(`Built the audiobooks page with ${count} book(s).`);
