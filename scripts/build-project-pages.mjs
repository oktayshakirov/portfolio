#!/usr/bin/env node
// Builds one static page per entry in data/project-pages.json, so the main
// projects have their own URL that search engines can read. Run it after
// editing a page, or a project card that has a "page":
//
//   node scripts/build-project-pages.mjs
//
// Writes projects/<slug>/index.html, projects/index.html (sends visitors to the
// Projects tab) and the project pages block in sitemap.xml. The cover and the
// store and website buttons come from the cards in data/projects.json.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://oktayshakirov.com";
const AUTHOR = { "@type": "Person", name: "Oktay Shakirov", url: `${SITE}/` };
const UP = "../../";

const read = (path) => readFileSync(join(ROOT, path), "utf8");
const pages = JSON.parse(read("data/project-pages.json"));
const projects = JSON.parse(read("data/projects.json"));

const esc = (s = "") => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const ld = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

const local = (path) => path.replace(/^\.\//, UP);

// Icons go into the page as SVG, so these pages need no icon script
const icon = (name) => read(`assets/vendor/ionicons/svg/${name}.svg`).trim()
  .replace("<svg ", '<svg aria-hidden="true" width="18" height="18" ');

// The buttons a page can show. The code is linked only when a project has
// nothing else to open.
const LINKS = [
  ["preview", "Website", "globe-outline"],
  ["ios", "App Store", "logo-apple"],
  ["android", "Google Play", "logo-google-playstore"],
];

function linksOf(cards) {
  const found = LINKS.flatMap(([key, label, icon]) =>
    cards.filter((c) => c.links?.[key]).map((c) => ({ url: c.links[key], label, icon })));
  if (found.length) return found;
  return cards.flatMap((c) => [c.links?.github || []].flat()).map((g) => ({
    url: g.url || g,
    label: g.label ? `GitHub: ${g.label}` : "Open source on GitHub",
    icon: "logo-github",
  }));
}

function page(p, i) {
  const cards = projects.filter((c) => c.page === p.slug);
  if (!cards.length) throw new Error(`${p.slug}: no card in data/projects.json has this page`);
  const url = `${SITE}/projects/${p.slug}/`;
  const cover = cards[0].image;
  const og = `assets/images/projects/pages/${p.slug}-og.jpg`;
  if (!existsSync(join(ROOT, og))) throw new Error(`${p.slug}: missing ${og}`);
  const links = linksOf(cards);
  const next = pages[(i + 1) % pages.length];
  const title = `${p.seoTitle} | Oktay Shakirov`;

  const thing = {
    "@type": p.schema, "@id": `${url}#project`, name: p.name, description: p.description,
    image: `${SITE}/${og}`, author: AUTHOR,
    url: links.find((l) => l.label === "Website")?.url || url,
    ...(p.schemaCategory && { applicationCategory: p.schemaCategory, operatingSystem: p.os }),
    ...(links.length && { sameAs: links.map((l) => l.url) }),
  };
  const graph = [
    { "@type": "WebPage", "@id": url, url, name: title, description: p.description,
      dateModified: p.updated, author: AUTHOR, mainEntity: { "@id": thing["@id"] } },
    thing,
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Oktay Shakirov", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: p.name, item: url },
    ] },
  ];

  const buttons = links.length ? `
      <div class="project-links">${links.map((l) => `
        <a href="${esc(l.url)}" target="_blank" rel="noopener">${icon(l.icon)} ${l.label}</a>`).join("")}
      </div>` : "";
  // Phone screenshots by default. "wideShots": [width, height] is for websites and landscape games.
  const [w, h] = p.wideShots || [420, 909];
  const shots = p.shots ? `
      <ul class="project-shots${p.wideShots ? " wide" : ""}" aria-label="Screenshots">${p.shots.map((s) => `
        <li><img src="${local(s.src)}" alt="${esc(s.alt)}" loading="lazy" width="${w}" height="${h}"></li>`).join("")}
      </ul>` : "";
  const video = p.video ? `
      <section class="prompt-video">
        <h2>${esc(p.videoHeading)}</h2>
        <button class="yt-lite" type="button" data-id="${esc(p.video.id)}" aria-label="Play: ${esc(p.video.title)}">
          <img src="https://i.ytimg.com/vi/${esc(p.video.id)}/maxresdefault.jpg" alt="${esc(p.video.title)}" loading="lazy" width="1280" height="720">
          <span class="yt-play" aria-hidden="true"></span>
        </button>
        <p class="prompt-video-title"><a href="https://www.youtube.com/watch?v=${esc(p.video.id)}" target="_blank" rel="noopener">${esc(p.video.title)}</a></p>
      </section>` : "";

  return `<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#276aa5">
  <meta name="author" content="Oktay Shakirov">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(p.description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Oktay Shakirov">
  <meta property="og:title" content="${esc(p.seoTitle)}">
  <meta property="og:description" content="${esc(p.description)}">
  <meta property="og:image" content="${SITE}/${og}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:url" content="${url}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(p.seoTitle)}">
  <meta name="twitter:description" content="${esc(p.description)}">
  <meta name="twitter:image" content="${SITE}/${og}">
  <meta name="twitter:creator" content="@oktayshakirov">
  <link rel="icon" href="${UP}assets/images/logo.ico" sizes="16x16 32x32 48x48">
  <link rel="apple-touch-icon" href="${UP}assets/images/apple-touch-icon.png">
  <link rel="stylesheet" href="${UP}assets/css/style.css">
  <link rel="stylesheet" href="${UP}assets/css/prompts.css">
  <link rel="preload" href="${UP}assets/fonts/poppins-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${UP}assets/fonts/poppins-600.woff2" as="font" type="font/woff2" crossorigin>
  ${ld({ "@context": "https://schema.org", "@graph": graph })}
</head>

<body>
  <main class="prompts-page">
    <article class="active prompt-article project-page">
      <nav class="prompt-topbar" aria-label="Breadcrumb">
        <a class="prompt-back" href="${UP}#projects">All projects</a>
        <span>${esc(p.badge || cards[0].type)}</span>
      </nav>
      <img class="project-cover" src="${local(cover)}" alt="${esc(p.name)} cover" width="1600" height="900" fetchpriority="high">
      <header>
        <h1 class="prompt-h1">${esc(p.headline)}</h1>
      </header>
      <p class="prompt-lead">${esc(p.lead)}</p>
      <p class="prompt-meta" aria-label="Built with">${p.stack.map((s) => `<span class="prompt-tag">${esc(s)}</span>`).join("")}</p>${buttons}${shots}

      <div class="prompt-body">
${read(`data/project-pages/${p.slug}.html`).trimEnd()}
      </div>
${video}
      <nav class="prompts-foot prompt-links" aria-label="More">
        <a href="../${next.slug}/">Next: ${esc(next.name)}</a>
        <a href="${UP}#projects">All projects</a>
        <a href="${UP}#contact">Contact me</a>
      </nav>
    </article>
  </main>
  <script type="module" src="${UP}assets/js/prompts.js"></script>
</body>

</html>
`;
}

pages.forEach((p, i) => {
  mkdirSync(join(ROOT, "projects", p.slug), { recursive: true });
  writeFileSync(join(ROOT, "projects", p.slug, "index.html"), page(p, i));
});

// Cards must not point to a page that does not exist
const missing = projects.filter((c) => c.page && !pages.some((p) => p.slug === c.page));
if (missing.length) throw new Error(`No page for: ${missing.map((c) => c.title).join(", ")}`);

// Someone who shortens the URL to /projects/ lands on the Projects tab
writeFileSync(join(ROOT, "projects/index.html"), `<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <title>Projects | Oktay Shakirov</title>
  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0; url=../#projects">
</head>

<body><a href="../#projects">Projects</a></body>

</html>
`);

const start = "<!-- projects:start -->", end = "<!-- projects:end -->";
const xml = read("sitemap.xml");
if (!xml.includes(start)) throw new Error("sitemap.xml has no projects markers");
const block = pages.map((p) => `  <url>
    <loc>${SITE}/projects/${p.slug}/</loc>
    <lastmod>${p.updated}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`).join("\n");
writeFileSync(join(ROOT, "sitemap.xml"),
  xml.replace(new RegExp(`${start}[\\s\\S]*${end}`), `${start}\n${block}\n  ${end}`));

console.log(`Built ${pages.length} project pages.`);
