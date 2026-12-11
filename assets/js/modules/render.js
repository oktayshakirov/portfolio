/**
 * Render Module
 * Handles dynamic content rendering from JSON data. The project cards are
 * rendered by scripts/build-projects.mjs, so keep this file free of imports
 * and browser APIs.
 */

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
        <ion-icon name="eye-outline"></ion-icon> Preview
      </a>
    `);
  }
  if (links.previewDisabled) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} preview coming soon" aria-disabled="true">
        <ion-icon name="eye-outline"></ion-icon> Preview
      </a>
    `);
  }
  if (links.previewShutDown) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} is no longer online" aria-disabled="true">
        <ion-icon name="eye-off-outline"></ion-icon> Shut Down
      </a>
    `);
  }
  if (links.ios) {
    buttonLinks.push(`
      <a href="${links.ios}" aria-label="Download ${title} on iOS" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-apple"></ion-icon> iPhone
      </a>
    `);
  }
  if (links.iosDisabled) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} on iOS coming soon" aria-disabled="true">
        <ion-icon name="logo-apple"></ion-icon> iPhone
      </a>
    `);
  }
  if (links.android) {
    buttonLinks.push(`
      <a href="${links.android}" aria-label="Download ${title} on Android" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-android"></ion-icon> Android
      </a>
    `);
  }
  if (links.androidDisabled) {
    buttonLinks.push(`
      <a href="#" class="disabled" aria-label="${title} on Android coming soon" aria-disabled="true">
        <ion-icon name="logo-android"></ion-icon> Android
      </a>
    `);
  }
  if (links.github) {
    buttonLinks.push(`
      <a href="${links.github}" aria-label="View ${title} on GitHub" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-github"></ion-icon> GitHub
      </a>
    `);
  }
  if (links.figma) {
    buttonLinks.push(`
      <a href="${links.figma}" aria-label="View ${title} design on Figma" target="_blank" rel="noopener noreferrer">
        <ion-icon name="logo-figma"></ion-icon> Figma
      </a>
    `);
  }

  return buttonLinks.length > 0
    ? `<div class="project-buttons">${buttonLinks.join("")}</div>`
    : "";
};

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
  } = project;

  // Archived projects only show up under the "Archive" filter
  const categoryString = archived ? "archive" : category.join(" ");
  const hasLink =
    links?.preview || links?.ios || links?.android || links?.github;

  const buttonsHTML = generateProjectButtonsHTML(title, links);

  const figureHTML = `
    <figure class="project-img">
      <img src="${image}" loading="lazy" alt="${title} project screenshot">
    </figure>`;

  const imageHTML = hasLink
    ? `<a href="${links.preview || links.ios || links.android || links.github}">${figureHTML}</a>`
    : figureHTML;

  return `
    <li class="project-item${archived ? "" : " active"}" data-filter-item data-category="${categoryString}">
      ${imageHTML}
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
  const { title, description, type, technologies, image, links } = project;

  return `
    <div class="building content-card">
      <figure class="building-img">
        <img src="${image}" loading="lazy" alt="${title} artwork">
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
 * Generate a titled timeline group (experience, education, certificates)
 * @param {Object} group - Group with group, icon and items
 * @param {Function} generateItemHTML - Renders a single item
 * @returns {string} HTML string
 */
export const generateTimelineGroupHTML = (group, generateItemHTML) => {
  // A group whose items are all archived stays hidden with them
  const archived =
    group.items.length > 0 && group.items.every((item) => item.archived);

  return `
    <section class="timeline"${archived ? " data-archived hidden" : ""}>
      <div class="title-wrapper">
        <div class="icon-box">
          <ion-icon name="${group.icon}"></ion-icon>
        </div>
        <h3 class="h3">${group.group}</h3>
      </div>
      <ol class="timeline-list">
        ${group.items.map(generateItemHTML).join("")}
      </ol>
    </section>
  `;
};

/**
 * Generate experience or education timeline item HTML
 * Leave out "organization" to show only the role and period.
 * @param {Object} item - Experience data object
 * @returns {string} HTML string
 */
export const generateExperienceHTML = (item) => {
  const meta = [item.organization, item.period].filter(Boolean).join(" · ");

  return `
    <li class="timeline-item">
      <h4 class="h4 timeline-item-title">${item.title}</h4>
      <span>${meta}</span>
      <p class="timeline-text">${item.description}</p>
    </li>
  `;
};

/**
 * Generate certificate HTML from certificate data
 * "archived": true hides it until the visitor asks to see all certificates.
 * @param {Object} cert - Certificate data object
 * @returns {string} HTML string
 */
export const generateCertificateHTML = (cert) => {
  return `
    <li class="timeline-item"${cert.archived ? " data-archived hidden" : ""}>
      <h4 class="h4 timeline-item-title">${cert.title}</h4>
      <p class="timeline-text">${cert.issuer}</p>
      <div class="certificate-container">
        <img src="${cert.image}" alt="${cert.title} Certificate" loading="lazy">
      </div>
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
        <ion-icon name="${social.icon}"></ion-icon>
      </a>
    </li>
  `;
};

/**
 * Normalize a link field that can be a URL string or a list of { url, label }
 * @param {string|Array<Object>} value - Link value from the JSON data
 * @returns {Array<Object>} List of { url, label }
 */
const toLinkList = (value) =>
  Array.isArray(value) ? value : [{ url: value }];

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
          <ion-icon name="hardware-chip-outline"></ion-icon> Free AI Skills
        </a>
      `);
    }
    if (links.website) {
      buttonLinks.push(`
        <a href="${links.website}" aria-label="Visit ${title}" target="_blank" rel="noopener noreferrer">
          <ion-icon name="globe-outline"></ion-icon> Website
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
          <ion-icon name="logo-github"></ion-icon> ${text}
        </a>
      `);
      });
    }
    if (links.instagram) {
      buttonLinks.push(`
        <a href="${links.instagram}" aria-label="View ${title} on Instagram" target="_blank" rel="noopener noreferrer">
          <ion-icon name="camera-outline"></ion-icon> Instagram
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
          <ion-icon name="videocam"></ion-icon> ${text}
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
          <ion-icon name="logo-tiktok"></ion-icon> ${text}
        </a>
      `);
      });
    }
    if (links.audiobooks) {
      buttonLinks.push(`
        <a href="${links.audiobooks}">
          <ion-icon name="book-outline"></ion-icon> See All Audiobooks
        </a>
      `);
    }
    if (links.spotify) {
      buttonLinks.push(`
        <a href="${links.spotify}" aria-label="Listen to ${title} on Spotify" target="_blank" rel="noopener noreferrer">
          <ion-icon name="musical-notes"></ion-icon> Spotify
        </a>
      `);
    }
    if (links.googlePlay) {
      buttonLinks.push(`
        <a href="${links.googlePlay}" aria-label="Listen to ${title} on Google Play" target="_blank" rel="noopener noreferrer">
          <ion-icon name="logo-google-playstore"></ion-icon> Google Play
        </a>
      `);
    }
    if (links.adobeStock) {
      buttonLinks.push(`
        <a href="${links.adobeStock}" aria-label="View ${title} on Adobe Stock" target="_blank" rel="noopener noreferrer">
          <ion-icon name="image-outline"></ion-icon> Adobe Stock
        </a>
      `);
    }
    if (links.shutterstock) {
      buttonLinks.push(`
        <a href="${links.shutterstock}" aria-label="View ${title} on Shutterstock" target="_blank" rel="noopener noreferrer">
          <ion-icon name="images-outline"></ion-icon> Shutterstock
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
