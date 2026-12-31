# Portfolio

My personal portfolio at [oktayshakirov.com](https://oktayshakirov.com). A fully responsive single-page site built with plain HTML, CSS and JavaScript modules. No framework: most content lives in JSON files. Projects, prompts and audiobooks are written into the pages by four small scripts, the rest is rendered in the browser.

<p align="center">
  <a href="https://oktayshakirov.com">
    <img src="./assets/images/projects/portfolio.webp" alt="Portfolio desktop preview" width="800">
  </a>
</p>

<p align="center">
  <a href="https://oktayshakirov.com"><strong>➥ Live Demo</strong></a>
</p>

## Features

- Tabs for About, Projects, Creative Work and Contact, each with a shareable link (for example [oktayshakirov.com/#projects](https://oktayshakirov.com/#projects)); education and certificates sit at the end of About, and old `#certificates` links still open the site
- Projects, creative work, certificates, skills and social links come from `data/*.json`
- Highlights that update themselves: years of experience and public GitHub repositories in the browser, apps in the stores, live websites and free prompts when the scripts run
- GitHub contribution calendar
- Project filter by category and a "Currently Building" card for work in progress
- Video call booking through Calendly in an in-page modal
- Animated starry background that pauses when the tab is hidden and respects "reduce motion"
- Self-hosted Poppins font and [Ionicons](https://ionic.io/ionicons), WebP images and native lazy loading
- Privacy policy pages for my mobile apps in `privacy-policy/`

## Running locally

The content is loaded with `fetch()`, so the site needs to be served over HTTP (opening `index.html` directly from disk won't load the data). Any static server works, for example:

```bash
npx http-server . -p 8123 -c-1
```

Then open [http://localhost:8123](http://localhost:8123). The VS Code Live Server extension works too.

## Project structure

```
index.html                   Page markup. The About tab is written here, the other tabs are rendered from data/
404.html                     Not found page
data/                        Content (see below)
assets/css/style.css         Layout and components
assets/css/starry-night.css  Starry background theme
assets/js/main.js            Entry point, starts all modules
assets/js/modules/           One module per feature (navigation, rendering, contact, analytics, ...)
assets/images/               Images (projects/, certificates/, icons)
assets/fonts/                Self-hosted Poppins
assets/vendor/ionicons/      Self-hosted Ionicons 7.4.0 (only the icons in use, see below)
privacy-policy/              App privacy policies
projects/                    One page per main project (built, see Project pages)
prompts/                     Free prompts: the catalogue and one page per prompt (built, see Prompts)
audiobooks/                  All my audiobooks on one page (built, see Audiobooks)
scripts/build-projects.mjs   Writes the project cards into index.html
scripts/build-project-pages.mjs  Builds projects/ and its block in sitemap.xml
scripts/build-prompts.mjs    Builds prompts/ and the prompts block in sitemap.xml
scripts/build-audiobooks.mjs Builds audiobooks/ and the audiobooks block in sitemap.xml
sitemap.xml, robots.txt      Search engines
CNAME                        Custom domain for GitHub Pages
```

## Editing content

| File | What it controls |
| --- | --- |
| `data/projects.json` | Projects tab (run the build after editing, see [Projects](#projects)) |
| `data/sideworks.json` | Creative Work tab |
| `data/audiobooks.json` | The `/audiobooks/` page (built, see Audiobooks) |
| `data/certificates.json` | Certificates at the end of the About tab |
| `data/technologies.json` | "Development Skills" icons on the About tab (`name`, `image`, `alt`) |
| `data/socials.json` | Social links in the sidebar and Contact tab (`icon` is an Ionicons name, see [Icons](#icons)) |

The intro text, highlights, languages, focus areas and strengths on the About tab are written directly in `index.html`.

### Prompts

`/prompts/` is a catalogue of free prompts from my videos, kept out of the navbar. The highlights on the About tab show how many there are. Every prompt has its own static page at `/prompts/<id>/` so search engines can read it: the prompt with a copy button first, then the article in `data/prompt-pages/<id>.html` (how to use it, what it checks, questions), the video, and structured data (Article, VideoObject, BreadcrumbList).

To add or edit one, change `data/prompts.json` and its page text, then build:

```bash
node scripts/build-prompts.mjs
```

Each entry has `id` (the URL), `title`, `headline` (the page's h1), `seoTitle`, `description` (meta and intro), `summary` (catalogue card), `tags`, `date`, `updated`, `video` (`id`, `title`, `url`, `uploadDate`), `moreVideos` (optional, a list of the same for older videos about the prompt), `coverVideo` (optional, the id of the video whose thumbnail the catalogue card and shared links use, default `video`), `cover` (optional, a picture in this repo that is used instead of YouTube's thumbnail everywhere), `body` (the page text file), `skill` (the command the prompt saves itself as, without the slash, shown on its page) and `prompt`. End the instructions of each prompt with a part that saves it as that skill, like the existing ones do. `aliases` lists old ids: `/prompts/#<old-id>` links redirect to the prompt's page.

Keep every prompt helpful but general: the principle, not the exact settings or the tools behind my videos, and nothing personal or private.

### Icons

Icons come from [Ionicons](https://ionic.io/ionicons) 7.4.0, served from `assets/vendor/ionicons/`. To keep the site light, only the icons in use are included, in `assets/vendor/ionicons/svg/`. To use a new icon, take it from the same library and version:

1. Find it at [ionic.io/ionicons](https://ionic.io/ionicons), for example `rocket-outline`
2. Download `https://unpkg.com/ionicons@7.4.0/dist/ionicons/svg/rocket-outline.svg` into `assets/vendor/ionicons/svg/`
3. Use it as `<ion-icon name="rocket-outline"></ion-icon>` or as an `icon` value in the data files

An icon whose SVG file is missing shows up as an empty space.

### Projects

The project cards are part of `index.html`, so search engines can read them without JavaScript. After editing `data/projects.json`, rebuild and commit the result:

```bash
node scripts/build-projects.mjs
```

It needs Node 22.7 or newer and nothing to install. Each project looks like this:

```json
{
  "title": "Drone Pal",
  "description": "One or two sentences about the project.",
  "category": ["applications"],
  "status": "Complete Build",
  "type": "Solo Project",
  "context": "School Project",
  "technologies": "React Native",
  "image": "./assets/images/projects/drone-pal.webp",
  "links": {
    "ios": "https://apps.apple.com/...",
    "android": "https://play.google.com/..."
  }
}
```

- `category`: any of `ai`, `websites`, `applications`, `games`, `designs` (these match the filter buttons in `loadFilters` in `assets/js/modules/data-loader.js`)
- `context` is optional and shown after `type`
- `links`: `preview`, `ios`, `android`, `github` and `figma` take a URL. `github` can also be a list of `{ "url", "label" }` for more than one repo. Set `previewDisabled`, `iosDisabled` or `androidDisabled` to `true` for a greyed-out "coming soon" button, or `previewShutDown` to `true` for a project that is no longer online
- `"currentlyBuilding": true` shows the project in the "Currently Building" card at the top instead of the grid
- `"archived": true` moves the project to the "Archive" filter. It also opens with the "Show older projects" button under the list, together with the other archived projects of the category on show
- `page` (optional) is the folder of the project's own page. The cover then gets a small "Details" button that opens it. A website and its app can share one page

The order of the file is the order on the site: the best projects come first. Do not add links to the code on app cards.

### Project pages

The main projects have their own page at `/projects/<slug>/`, so search engines can find them. The facts are in `data/project-pages.json`, the text in `data/project-pages/<slug>.html`, and the cover and the store and website buttons come from the project cards. After an edit, build:

```bash
node scripts/build-project-pages.mjs
```

Each entry has `slug`, `name`, `headline` (the page's h1), `seoTitle`, `description` (search results and shared links), `lead`, `stack`, `shots` (screenshots, 420 px wide; for websites and landscape games add `wideShots` with their size, such as `[760, 475]`), `updated`, `schema` with `schemaCategory` and `os` for the structured data, and optionally `badge` and `video`. Every page also needs a share image, `assets/images/projects/pages/<slug>-og.jpg` (1200x630). Keep the text short and general: what it does, how it is built, the hard part and a few questions.

### Side projects

Side projects have `title`, `categories` (a list of labels), `description`, `image`, `alt` and `links`. Supported links are `website`, `github`, `youtube`, `tiktok`, `instagram`, `spotify`, `googlePlay`, `adobeStock` and `shutterstock`. `github`, `youtube` and `tiktok` can also be a list of `{ "url": "...", "label": "..." }` to show several buttons. Two links stay on the site: `prompts` (a "Free AI Skills" button, `"./prompts/"`, always shown first) and `audiobooks` (a "See All Audiobooks" button, `"./audiobooks/"`).

### Audiobooks

`/audiobooks/` lists every audiobook from `data/audiobooks.json` in the order of the file (newest first), kept out of the navbar like `/prompts/`. There is no page per book: each card links to the stores. To add or edit a book, change `data/audiobooks.json`, then build:

```bash
node scripts/build-audiobooks.mjs
```

Each book has `title`, `subtitle`, `topic`, `runtime` (for example `"58 min"`), `cover` (a square WebP in `assets/images/audiobooks/`, 400 px is enough) and `links` with `spotify` and/or `googlePlay`. A book shows a button for each store it has, and its cover opens the first one. The page also carries structured data (an ItemList of Audiobook entries).

### Fly Through Berlin

`/berlin/` is a small 3D Berlin to fly a drone through, made with Three.js. It is a page of its own: no build step, and nothing from the rest of the site is loaded. `js/web.js` holds the start screen and the thumb sticks for phones, `js/main.js` the drone and the camera, and `places/` one folder for each place with its map, landmarks and light.

The map data in `berlin/places/` comes from [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors and is available under the ODbL, not under the MIT license of this repo. Keep the credit on the page visible.

### Certificates

`certificates.json` is a list of cards: `title`, `issuer`, `image` (the scan, opened in the viewer) and one mark for the card: `logo` (an image), `icon` (an Ionicons name, see [Icons](#icons)) or `level` (short text such as `"C1"`). Add `"archived": true` to hide a certificate behind the "Show all" line under the list, and keep the archived ones last. The qualification above the list is written in `index.html`.

## Using this portfolio as a template

If you build your own portfolio from this code, update these places:

- **Google Analytics:** in `assets/js/modules/analytics.js`, replace `G-G1H2WJ7XH4` with your own tracking ID and update `AUTHORIZED_DOMAINS` with your domain(s). Analytics only runs on the listed domains, so copies of this site don't send traffic to my account.
- **GitHub:** the username in `assets/js/modules/highlights.js` (`GITHUB_USERNAME`, plus `CAREER_START_YEAR`) and in `assets/js/modules/github-calendar.js`
- **Calendly:** `CALENDLY_URL` in `assets/js/modules/contact.js`
- **SEO:** meta tags in `index.html`, structured data in `assets/js/modules/seo.js`, `sitemap.xml`, `robots.txt` and `CNAME`
- **Ads:** the AdSense meta tag in `index.html` and `app-ads.txt`

## Attribution

When this portfolio runs on any domain other than oktayshakirov.com, it shows a small "Made by Oktay Shakirov" credit in the sidebar. Please keep it visible. The credit is added back automatically if it's removed.

If you'd like to use this portfolio without the credit, get in touch:

- **Email:** info@oktayshakirov.com
- **LinkedIn:** [oktayshakirov](https://www.linkedin.com/in/oktayshakirov)

## License

MIT, see [LICENSE](./LICENSE).

*Translation: Of course you can use this for your project! Just make sure to say where you got this from :)*
