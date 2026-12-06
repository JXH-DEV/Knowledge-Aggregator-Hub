import { el, t } from "./lib/dom.js";

// archive.org's reader is heavy, so only load it on click
export function initScans() {
  for (const block of document.querySelectorAll("[data-scan]")) {
    const button = block.querySelector("[data-scan-load]");
    const stage = block.querySelector("[data-scan-stage]");
    button.hidden = false;
    button.addEventListener("click", () => {
      const frame = el("iframe", {
        src: `https://archive.org/embed/${encodeURIComponent(block.dataset.scan)}`,
        title: t("scanTitle"),
        allowfullscreen: true,
        loading: "lazy",
        referrerpolicy: "strict-origin-when-cross-origin",
      });
      stage.replaceChildren(frame);
      stage.hidden = false;
      button.hidden = true;
      frame.focus();
    });
  }
}
