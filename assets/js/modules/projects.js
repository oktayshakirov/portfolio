/**
 * Projects Module
 * Handles project filtering and image loading. The cards themselves are already
 * in index.html (built from data/projects.json by scripts/build-projects.mjs).
 */

/**
 * Show a loading bar on project images until they have loaded (or failed to)
 */
export const initProjectImages = () => {
  document.querySelectorAll(".project-img img").forEach((img) => {
    if (img.complete) return;
    const figure = img.closest(".project-img");
    const done = () => figure.classList.remove("loading");

    figure.classList.add("loading");
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });
};

// The category on show, and whether its archived projects are shown with it
let currentCategory = "all";
let archiveOpen = false;

/**
 * Show the projects of the current category. Archived ones stay out until the
 * visitor opens them with the button under the list or the "Archive" filter.
 */
const renderProjects = () => {
  let archivedCount = 0;

  document.querySelectorAll("[data-filter-item]").forEach((item) => {
    const categories = item.dataset.category?.split(" ") || [];
    const archived = categories.includes("archive");
    const matches =
      currentCategory === "all" || categories.includes(currentCategory);

    if (matches && archived) archivedCount += 1;
    item.classList.toggle(
      "active",
      matches && (!archived || archiveOpen || currentCategory === "archive"),
    );
  });

  const toggle = document.querySelector("[data-archive-toggle]");
  if (!toggle) return;
  toggle.hidden = currentCategory === "archive" || archivedCount === 0;
  toggle.setAttribute("aria-expanded", String(archiveOpen));
  toggle.querySelector("[data-archive-label]").textContent = archiveOpen
    ? "Hide older projects"
    : `Show ${archivedCount} older project${archivedCount === 1 ? "" : "s"}`;
};

/**
 * Filter projects based on selected category
 * @param {string} selectedValue - Selected filter value
 */
const filterProjects = (selectedValue) => {
  currentCategory = selectedValue;
  archiveOpen = false;
  renderProjects();
};

/**
 * The button under the projects that shows and hides the archived ones
 */
const initArchiveToggle = () => {
  const toggle = document.querySelector("[data-archive-toggle]");
  if (!toggle) return;

  toggle.addEventListener("click", () => {
    archiveOpen = !archiveOpen;
    renderProjects();
    // The list just got shorter: stay at its end instead of landing further down
    if (!archiveOpen) toggle.scrollIntoView({ block: "center" });
  });
  renderProjects();
};

/**
 * Initialize project filtering
 */
export const initProjectFilter = () => {
  const select = document.querySelector("[data-select]");
  const selectItems = document.querySelectorAll("[data-select-item]");
  const selectValue = document.querySelector("[data-select-value]");
  const filterBtns = document.querySelectorAll("[data-filter-btn]");

  if (!select || !selectValue) {
    console.warn("Project filter elements not found");
    return;
  }

  // Mobile select dropdown
  select.addEventListener("click", () => {
    select.classList.toggle("active");
  });

  selectItems.forEach((item) => {
    item.addEventListener("click", () => {
      const selectedValue = item.textContent.trim().toLowerCase();
      selectValue.textContent = item.textContent.trim();
      select.classList.remove("active");
      filterProjects(selectedValue);
    });
  });

  // Desktop filter buttons
  let lastClickedBtn = filterBtns[0];
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selectedValue = btn.textContent.trim().toLowerCase();
      selectValue.textContent = btn.textContent.trim();
      filterProjects(selectedValue);

      lastClickedBtn.classList.remove("active");
      btn.classList.add("active");
      lastClickedBtn = btn;
    });
  });

  initArchiveToggle();
};
