/**
 * Render Module
 * Handles dynamic content rendering from JSON data. The project cards are
 * rendered by scripts/build-projects.mjs, so keep this file free of imports
 * and browser APIs.
 */

/**
 * Normalize a link field that can be a URL string or a list of { url, label }
 * @param {string|Array<Object>} value - Link value from the JSON data
 * @returns {Array<Object>} List of { url, label }
 */
const toLinkList = (value) =>
  Array.isArray(value) ? value : [{ url: value }];

/**
 * Generate the link buttons of a project (preview, stores, GitHub, Figma)
 * @param {string} title - Project title
 * @param {Object} links - Project links
 * @returns {string} HTML string
 */
const generateProjectButtonsHTML = (title, links) => {
  if (!links) return "";

  const buttonLinks = [];

  if (links.preview) {
    buttonLinks.push(`
      <a href="${links.preview}" aria-label="Preview ${title}" target="_blank" rel="noopener noreferrer">
        <ion-icon name="eye-outline" aria-hidden="true"></ion-icon> Preview
      </a>
    `);
  }
  if (links.previewDisabled) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} preview coming soon" aria-disabled="true">
        <ion-icon name="eye-outline" aria-hidden="true"></ion-icon> Preview
      </a>
    `);
  }
  if (links.previewShutDown) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} is no longer online" aria-disabled="true">
        <ion-icon name="eye-off-outline" aria-hidden="true"></ion-icon> Shut Down
      </a>
    `);
  }
  if (links.ios) {
    buttonLinks.push(`
      <a href="${links.ios}" aria-label="Download ${title} for iPhone" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-apple" aria-hidden="true"></ion-icon> iPhone
      </a>
    `);
  }
  if (links.iosDisabled) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} on iOS coming soon" aria-disabled="true">
        <ion-icon name="logo-apple" aria-hidden="true"></ion-icon> iPhone
      </a>
    `);
  }
  if (links.android) {
    buttonLinks.push(`
      <a href="${links.android}" aria-label="Download ${title} for Android" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-android" aria-hidden="true"></ion-icon> Android
      </a>
    `);
  }
  if (links.androidDisabled) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} on Android coming soon" aria-disabled="true">
        <ion-icon name="logo-android" aria-hidden="true"></ion-icon> Android
      </a>
    `);
  }
  if (links.github) {
    toLinkList(links.github).forEach(({ url, label }) => {
      buttonLinks.push(`
      <a href="${url}" aria-label="${label ? `GitHub: ${label}, ${title}` : `View ${title} on GitHub`}" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-github" aria-hidden="true"></ion-icon> ${label ? `GitHub: ${label}` : "GitHub"}
      </a>
    `);
    });
  }
  if (links.figma) {
    buttonLinks.push(`
      <a href="${links.figma}" aria-label="View ${title} design on Figma" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-figma" aria-hidden="true"></ion-icon> Figma
      </a>
    `);
  }

  return buttonLinks.length > 0
    ? `<div class="project-buttons">${buttonLinks.join("")}</div>`
    : "";
};

/**
 * Generate the small button on a project's cover that opens its own page
 * @param {string} title - Project title
 * @param {string} page - Folder of the page in projects/
 * @returns {string} HTML string
 */
const generatePageLinkHTML = (title, page) =>
  page
    ? `
      <a class="project-page-link" href="./projects/${page}/" aria-label="Details about ${title}">
        Details <ion-icon name="arrow-forward-outline" aria-hidden="true"></ion-icon>
      </a>`
    : "";

/**
 * Generate project HTML from project data
 * @param {Object} project - Project data object
 * @returns {string} HTML string
 */
export const generateProjectHTML = (project) => {
  const {
    title,
    description,
    category,
    status,
    type,
    context,
    technologies,
    image,
    links,
    archived,
    page,
  } = project;

  // Archived projects stay hidden until the visitor asks for them
  const categoryString = [...category, ...(archived ? ["archive"] : [])].join(" ");
  const coverLink =
    links?.preview ||
    links?.ios ||
    links?.android ||
    (page && `./projects/${page}/`) ||
    links?.github;

  const buttonsHTML = generateProjectButtonsHTML(title, links);

  const figureHTML = `
    <figure class="project-img">
      <img src="${image}" loading="lazy" alt="${title} project screenshot">
    </figure>`;

  const imageHTML = coverLink
    ? `<a href="${coverLink}"${/^https?:/.test(coverLink) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${figureHTML}</a>`
    : figureHTML;

  return `
    <li class="project-item${archived ? "" : " active"}" data-filter-item data-category="${categoryString}">
      ${imageHTML}${generatePageLinkHTML(title, page)}
      <h3 class="project-title">${title}</h3>
      ${description ? `<p class="project-description">${description}</p>` : ""}
      <p class="project-category">${status}</p>
      <p class="project-category">${type}${context ? ` · ${context}` : ""}</p>
      <p class="project-development">${technologies}</p>
      ${buttonsHTML}
    </li>
  `;
};

/**
 * Generate the "Currently Building" card for a project in development
 * @param {Object} project - Project data object
 * @returns {string} HTML string
 */
export const generateCurrentlyBuildingHTML = (project) => {
  const { title, description, type, technologies, image, links, page } = project;

  return `
    <div class="building content-card">
      <figure class="building-img">
        <img src="${image}" loading="lazy" alt="${title} artwork">${generatePageLinkHTML(title, page)}
      </figure>
      <div class="building-content">
        <p class="building-badge"><span class="building-dot" aria-hidden="true"></span> Currently Building</p>
        <h3 class="h3 building-title">${title}</h3>
        ${description ? `<p class="building-text">${description}</p>` : ""}
        ${type ? `<p class="building-tech">${type}</p>` : ""}
        <p class="building-tech">${technologies}</p>
        ${generateProjectButtonsHTML(title, links)}
      </div>
    </div>
  `;
};

/**
 * Generate filter buttons HTML (desktop)
 * @param {Array<string>} categories - Array of category names
 * @returns {string} HTML string
 */
export const generateFilterButtonsHTML = (categories) => {
  return categories
    .map((category, index) => {
      const activeClass = index === 0 ? ' class="active"' : "";
      return `
      <li class="filter-item">
        <button${activeClass} data-filter-btn>${category}</button>
      </li>
    `;
    })
    .join("");
};

/**
 * Generate filter select items HTML (mobile)
 * @param {Array<string>} categories - Array of category names
 * @returns {string} HTML string
 */
export const generateFilterSelectHTML = (categories) => {
  return categories
    .map(
      (category) => `
    <li class="select-item">
      <button data-select-item>${category}</button>
    </li>
  `,
    )
    .join("");
};

/**
 * Generate technology HTML from technology data
 * @param {Object} tech - Technology data object
 * @returns {string} HTML string
 */
export const generateTechnologyHTML = (tech) => {
  return `
    <li class="technologies-item">
      <img src="${tech.image}" alt="${tech.alt}" loading="lazy">
    </li>
  `;
};

/**
 * Generate one certificate card. It links to the certificate's image, which
 * certificates.js opens in the viewer.
 * "archived": true hides it until the visitor asks to see all certificates.
 * @param {Object} cert - { title, issuer, image, logo | icon | level, archived }
 * @returns {string} HTML string
 */
export const generateCertificateHTML = (cert) => {
  const { title, issuer, image, logo, icon, level, archived } = cert;

  let mark = `<ion-icon name="${icon}" aria-hidden="true"></ion-icon>`;
  if (logo) mark = `<img src="${logo}" alt="" loading="lazy">`;
  if (level) mark = level;

  return `
    <li class="cert-item"${archived ? " data-archived hidden" : ""}>
      <a class="cert-link" href="${image}" data-certificate data-title="${title}" data-issuer="${issuer}" target="_blank" rel="noopener noreferrer">
        <span class="cert-mark" aria-hidden="true">${mark}</span>
        <span class="cert-text">
          <span class="cert-title">${title}</span>
          <span class="cert-issuer">${issuer}</span>
        </span>
        <ion-icon class="cert-view" name="eye-outline" aria-hidden="true"></ion-icon>
      </a>
    </li>
  `;
};

/**
 * Generate social link HTML from social data
 * @param {Object} social - Social data object
 * @param {string} className - CSS class for the link (default: "social-link")
 * @returns {string} HTML string
 */
export const generateSocialHTML = (social, className = "social-link") => {
  return `
    <li class="social-item">
      <a href="${social.url}" class="${className}" aria-label="Visit ${social.name}" target="_blank" rel="noopener noreferrer">
        <ion-icon name="${social.icon}" aria-hidden="true"></ion-icon>
      </a>
    </li>
  `;
};

/**
 * Generate sidework HTML from sidework data
 * @param {Object} sidework - Sidework data object
 * @returns {string} HTML string
 */
export const generateSideworkHTML = (sidework) => {
  const { title, categories, description, image, alt, links } = sidework;

  let buttonsHTML = "";
  if (links) {
    const buttonLinks = [];

    // Free AI skills first: on OktAI it is the main button, YouTube second
    if (links.prompts) {
      buttonLinks.push(`
        <a href="${links.prompts}" aria-label="Free AI skills from the ${title} videos">
          <ion-icon name="hardware-chip-outline" aria-hidden="true"></ion-icon> Free AI Skills
        </a>
      `);
    }
    if (links.website) {
      buttonLinks.push(`
        <a href="${links.website}" aria-label="Visit ${title}" target="_blank" rel="noopener noreferrer">
          <ion-icon name="globe-outline" aria-hidden="true"></ion-icon> Website
        </a>
      `);
    }
    if (links.github) {
      toLinkList(links.github).forEach(({ url, label }) => {
        const text = label ? `GitHub: ${label}` : "GitHub";
        buttonLinks.push(`
        <a href="${url}" aria-label="View ${title}${
          label ? ` ${label}` : ""
        } on GitHub" target="_blank" rel="noopener noreferrer">
          <ion-icon name="logo-github" aria-hidden="true"></ion-icon> ${text}
        </a>
      `);
      });
    }
    if (links.instagram) {
      buttonLinks.push(`
        <a href="${links.instagram}" aria-label="View ${title} on Instagram" target="_blank" rel="noopener noreferrer">
          <ion-icon name="camera-outline" aria-hidden="true"></ion-icon> Instagram
        </a>
      `);
    }
    if (links.youtube) {
      toLinkList(links.youtube).forEach(({ url, label }) => {
        const text = label ? `YouTube: ${label}` : "YouTube";
        buttonLinks.push(`
        <a href="${url}" aria-label="View ${title}${
          label ? ` ${label}` : ""
        } on YouTube" target="_blank" rel="noopener noreferrer">
          <ion-icon name="videocam" aria-hidden="true"></ion-icon> ${text}
        </a>
      `);
      });
    }
    if (links.tiktok) {
      toLinkList(links.tiktok).forEach(({ url, label }) => {
        const text = label ? `TikTok: ${label}` : "TikTok";
        buttonLinks.push(`
        <a href="${url}" aria-label="View ${title}${
          label ? ` ${label}` : ""
        } on TikTok" target="_blank" rel="noopener noreferrer">
          <ion-icon name="logo-tiktok" aria-hidden="true"></ion-icon> ${text}
        </a>
      `);
      });
    }
    if (links.audiobooks) {
      buttonLinks.push(`
        <a href="${links.audiobooks}">
          <ion-icon name="book-outline" aria-hidden="true"></ion-icon> See All Audiobooks
        </a>
      `);
    }
    if (links.spotify) {
      buttonLinks.push(`
        <a href="${links.spotify}" aria-label="Listen to ${title} on Spotify" target="_blank" rel="noopener noreferrer">
          <ion-icon name="musical-notes" aria-hidden="true"></ion-icon> Spotify
        </a>
      `);
    }
    if (links.googlePlay) {
      buttonLinks.push(`
        <a href="${links.googlePlay}" aria-label="Listen to ${title} on Google Play" target="_blank" rel="noopener noreferrer">
          <ion-icon name="logo-google-playstore" aria-hidden="true"></ion-icon> Google Play
        </a>
      `);
    }
    if (links.adobeStock) {
      buttonLinks.push(`
        <a href="${links.adobeStock}" aria-label="View ${title} on Adobe Stock" target="_blank" rel="noopener noreferrer">
          <ion-icon name="image-outline" aria-hidden="true"></ion-icon> Adobe Stock
        </a>
      `);
    }
    if (links.shutterstock) {
      buttonLinks.push(`
        <a href="${links.shutterstock}" aria-label="View ${title} on Shutterstock" target="_blank" rel="noopener noreferrer">
          <ion-icon name="images-outline" aria-hidden="true"></ion-icon> Shutterstock
        </a>
      `);
    }

    if (buttonLinks.length > 0) {
      buttonsHTML = `<div class="project-buttons">${buttonLinks.join(
        "",
      )}</div>`;
    }
  }

  const categoriesHTML = categories
    .map((cat) => `<p class="sidework-category">${cat}</p>`)
    .join('<span class="dot"></span>');

  return `
    <li class="sidework-card">
      <figure class="sidework-banner-box">
        <img src="${image}" alt="${alt}" loading="lazy">
      </figure>
      <div class="sidework-content">
        <div class="sidework-meta">
          ${categoriesHTML}
        </div>
        <h3 class="h3 sidework-item-title">${title}</h3>
        <p class="sidework-text">${description}</p>
      </div>
      ${buttonsHTML}
    </li>
  `;
};

/**
 * Generate sidework cards split into independent columns (masonry), so each
 * card keeps its natural height. Cards alternate between columns to keep the
 * left-to-right reading order of a regular grid.
 * @param {Array<Object>} sideworks - Sidework data objects
 * @param {number} columnCount - Number of columns
 * @returns {string} HTML string
 */
export const generateSideworkColumnsHTML = (sideworks, columnCount) => {
  return Array.from({ length: columnCount }, (_, column) => {
    const cards = sideworks
      .filter((_, index) => index % columnCount === column)
      .map(generateSideworkHTML)
      .join("");

    return `<li class="sidework-column"><ul>${cards}</ul></li>`;
  }).join("");
};
