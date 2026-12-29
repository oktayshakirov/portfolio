/**
 * Certificates Module
 * The certificates in About are links to their images. This opens them in a
 * viewer on the page and handles the "Show all" toggle for the archived ones.
 */

/**
 * Set up the certificates once they are rendered
 */
export const initCertificates = () => {
  initArchivedCertificates();
  initCertificateViewer();
};

/**
 * The viewer: a dialog with the certificate's image and arrows to go through
 * the ones that are showing. Without it the links still open the images.
 */
const initCertificateViewer = () => {
  const section = document.querySelector(".education");
  if (!section || typeof HTMLDialogElement === "undefined") return;

  const viewer = document.createElement("dialog");
  viewer.className = "cert-viewer";
  viewer.setAttribute("aria-label", "Certificate");
  viewer.innerHTML = `
    <figure class="cert-viewer-figure">
      <img class="cert-viewer-img" alt="">
      <figcaption class="cert-viewer-caption" aria-live="polite">
        <span class="cert-title"></span>
        <span class="cert-issuer"></span>
      </figcaption>
    </figure>
    <button class="cert-viewer-button cert-viewer-prev" type="button" data-step="-1" aria-label="Previous certificate">
      <ion-icon name="chevron-back-outline" aria-hidden="true"></ion-icon>
    </button>
    <button class="cert-viewer-button cert-viewer-next" type="button" data-step="1" aria-label="Next certificate">
      <ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon>
    </button>
    <button class="cert-viewer-button cert-viewer-close" type="button" data-close aria-label="Close certificate">
      <ion-icon name="close" aria-hidden="true"></ion-icon>
    </button>
  `;
  document.body.appendChild(viewer);

  const image = viewer.querySelector(".cert-viewer-img");
  const title = viewer.querySelector(".cert-title");
  const issuer = viewer.querySelector(".cert-issuer");
  let links = [];
  let current = 0;

  const show = (index) => {
    current = (index + links.length) % links.length;
    const link = links[current];
    image.src = link.href;
    image.alt = `Certificate: ${link.dataset.title}, ${link.dataset.issuer}`;
    title.textContent = link.dataset.title;
    issuer.textContent = link.dataset.issuer;
  };

  section.addEventListener("click", (e) => {
    const link = e.target.closest("[data-certificate]");
    // Leave "open in a new tab" clicks to the browser
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;

    e.preventDefault();
    links = [...section.querySelectorAll("[data-certificate]")].filter(
      (el) => !el.closest("[hidden]"),
    );
    show(links.indexOf(link));
    viewer.showModal();
    document.documentElement.classList.add("cert-viewer-open");
  });

  viewer.addEventListener("click", (e) => {
    const step = e.target.closest("[data-step]");
    if (step) show(current + Number(step.dataset.step));
    else if (!e.target.closest(".cert-viewer-img")) viewer.close();
  });

  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });

  // Also runs when Escape closes it
  viewer.addEventListener("close", () => {
    document.documentElement.classList.remove("cert-viewer-open");
    image.removeAttribute("src");
  });
};

/**
 * The line under the certificates that says how many are archived, with a
 * button that shows them in place and hides them again
 */
const initArchivedCertificates = () => {
  const note = document.querySelector("[data-certificates-note]");
  const list = document.querySelector(".certificates-list");
  if (!note || !list) return;

  const archived = list.querySelectorAll("[data-archived]");
  if (archived.length === 0) return;

  const toggle = note.querySelector("[data-certificates-toggle]");
  const collapsedText = note.querySelector("[data-certificates-collapsed]");
  const expandedText = note.querySelector("[data-certificates-expanded]");
  note.querySelector("[data-certificates-count]").textContent =
    archived.length;

  const root = document.documentElement;

  // The button stays where the visitor clicked it. The browser's scroll
  // anchoring can't be trusted with that here: opening, it pushes the
  // certificates above the screen; closing, its anchor can be one of the
  // certificates being hidden, and the page drops to Contact. So it is off
  // for the toggle and the scroll is corrected by hand. Opening, the archived
  // certificates (the last ones) push the button down, so the page stays put.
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
