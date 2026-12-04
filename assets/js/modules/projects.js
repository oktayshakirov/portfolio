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

/**
 * Filter projects based on selected category
 * @param {string} selectedValue - Selected filter value
 */
const filterProjects = (selectedValue) => {
  const filterItems = document.querySelectorAll("[data-filter-item]");

  filterItems.forEach((item) => {
    const categories = item.dataset.category?.split(" ") || [];
    const matches =
      selectedValue === "all"
        ? !categories.includes("archive")
        : categories.includes(selectedValue);
    if (matches) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  const archiveNote = document.querySelector("[data-archive-note]");
  if (archiveNote) archiveNote.hidden = selectedValue !== "all";
};

/**
 * The line under the projects that says how many are in the archive
 * @param {NodeList} filterBtns - Filter buttons
 */
const initArchiveNote = (filterBtns) => {
  const note = document.querySelector("[data-archive-note]");
  const count = document.querySelectorAll('[data-category="archive"]').length;
  if (!note || count === 0) return;

  note.querySelector("[data-archive-count]").textContent = count;
  note.hidden = false;
  note.querySelector("[data-archive-link]").addEventListener("click", () => {
    Array.from(filterBtns)
      .find((btn) => btn.textContent.trim() === "Archive")
      ?.click();
    document.querySelector(".project-list").scrollIntoView();
  });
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

  initArchiveNote(filterBtns);
};
