/**
 * Certificates Module
 * Handles certificate image click events and the "Show all" toggle for
 * archived certificates
 */

/**
 * Initialize certificate image click handlers
 */
export const initCertificates = () => {
  const certificateImages = document.querySelectorAll(
    ".certificate-container img"
  );

  certificateImages.forEach((img) => {
    img.addEventListener("click", () => {
      window.open(img.src, "_blank");
    });
    img.style.cursor = "pointer";
    img.setAttribute("role", "button");
    img.setAttribute("tabindex", "0");
    img.setAttribute("aria-label", "Open certificate in new window");

    // Keyboard support
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        window.open(img.src, "_blank");
      }
    });
  });

  initArchivedCertificates();
};

/**
 * The line under the certificates that says how many are archived, with a
 * button that shows them in place and hides them again
 */
const initArchivedCertificates = () => {
  const note = document.querySelector("[data-certificates-note]");
  const list = document.querySelector(".certificates-list");
  if (!note || !list) return;

  const archivedItems = list.querySelectorAll(".timeline-item[data-archived]");
  const archived = list.querySelectorAll("[data-archived]");
  if (archivedItems.length === 0) return;

  const toggle = note.querySelector("[data-certificates-toggle]");
  const collapsedText = note.querySelector("[data-certificates-collapsed]");
  const expandedText = note.querySelector("[data-certificates-expanded]");
  note.querySelector("[data-certificates-count]").textContent =
    archivedItems.length;

  const root = document.documentElement;

  // The button stays where the visitor clicked it. The browser's scroll
  // anchoring can't be trusted with that here: opening, it pushes the
  // certificates above the screen; closing, its anchor can be one of the
  // certificates being hidden, and the page drops to Contact. So it is off
  // for the toggle and the scroll is corrected by hand. Opening, the archived
  // group (the last one) then opens downward from the button.
  const setExpanded = (expanded) => {
    const buttonTop = toggle.getBoundingClientRect().top;
    root.style.overflowAnchor = "none";

    archived.forEach((el) => {
      el.hidden = !expanded;
    });
    collapsedText.hidden = expanded;
    expandedText.hidden = !expanded;
    toggle.textContent = expanded ? "Show fewer" : "Show all";
    toggle.setAttribute("aria-expanded", String(expanded));

    if (!expanded) {
      window.scrollBy(0, toggle.getBoundingClientRect().top - buttonTop);
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        root.style.overflowAnchor = "";
      }),
    );
  };

  // The markup and the rendered certificates start collapsed
  toggle.addEventListener("click", () => {
    setExpanded(toggle.getAttribute("aria-expanded") !== "true");
  });

  note.hidden = false;
};
