import { copyText, flash, getPageData, syncLanguageLinks, t } from "./lib/dom.js";

getPageData();

function initCopyButtons() {
  for (const button of document.querySelectorAll("[data-copy]")) button.hidden = false;
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    const value = button.dataset.copy;
    const absolute = value.startsWith("/") ? new URL(value, location.origin).href : value;
    if (await copyText(absolute)) {
      flash(button, t("copied"));
      return;
    }
    const code = button.closest(".ep")?.querySelector(".ep-url");
    if (code) {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });
}

function lazy(selector, load) {
  if (document.querySelector(selector)) {
    load().catch((error) => console.error(error));
  }
}

initCopyButtons();
syncLanguageLinks();
addEventListener("hashchange", syncLanguageLinks);

lazy("#filters", () => import("./filters.js").then((m) => m.initFilters()));
lazy("[data-list-filter]", () => import("./list-filter.js").then((m) => m.initListFilters()));
lazy("[data-run], #api-tabs", () => import("./endpoints.js").then((m) => m.initEndpoints()));
lazy("[data-pdf-viewer]", () => import("./pdf-viewer.js").then((m) => m.initPdfViewers()));
lazy("[data-scan]", () => import("./scan.js").then((m) => m.initScans()));
lazy("#quran-reader", () => import("./quran-reader.js").then((m) => m.initQuranReader()));
lazy("#hadith-reader", () => import("./hadith-reader.js").then((m) => m.initHadithReader()));
lazy("#search-results", () => import("./search.js").then((m) => m.initSearch()));
