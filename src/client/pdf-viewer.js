import { el, t } from "./lib/dom.js";

const ZOOM_PRESETS = ["page-width", "page-fit", "0.5", "0.75", "1", "1.25", "1.5", "2"];

let libraries;

function loadStylesheet(href) {
  if (!href || document.querySelector(`link[data-viewer-style]`)) return;
  document.head.append(el("link", { rel: "stylesheet", href, "data-viewer-style": true }));
}

function loadLibraries(base, cssHref) {
  libraries ??= (async () => {
    loadStylesheet(cssHref);
    const pdfjsLib = await import("pdfjs-dist/build/pdf.min.mjs");
    // pdf_viewer.mjs looks for the core lib on globalThis.pdfjsLib
    globalThis.pdfjsLib = pdfjsLib;
    const viewer = await import("pdfjs-dist/web/pdf_viewer.mjs");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
    return { pdfjsLib, viewer };
  })();
  return libraries;
}

function button(label, text, attrs = {}) {
  return el("button", { type: "button", class: "btn btn-icon", "aria-label": label, title: label, ...attrs }, text);
}

function buildToolbar(url) {
  const pageInput = el("input", { type: "number", min: "1", value: "1", class: "pdf-page-input", "aria-label": t("viewer.page"), inputmode: "numeric" });
  const pageTotal = el("span", { class: "pdf-page-total" }, "");
  const zoom = el(
    "select",
    { class: "pdf-zoom", "aria-label": t("viewer.zoom") },
    ZOOM_PRESETS.map((value) =>
      el("option", { value }, value === "page-width" ? t("viewer.fitWidth") : value === "page-fit" ? t("viewer.fitPage") : `${Math.round(Number(value) * 100)}%`),
    ),
  );
  const custom = el("option", { value: "custom", hidden: true }, "");
  zoom.append(custom);
  const findInput = el("input", { type: "search", class: "pdf-find-input", placeholder: t("viewer.find"), "aria-label": t("viewer.find") });
  const findStatus = el("span", { class: "pdf-find-status", role: "status" });

  const controls = {
    prev: button(t("viewer.prev"), "‹"),
    next: button(t("viewer.next"), "›"),
    zoomOut: button(t("viewer.zoomOut"), "−"),
    zoomIn: button(t("viewer.zoomIn"), "+"),
    findPrev: button(t("viewer.findPrev"), "↑"),
    findNext: button(t("viewer.findNext"), "↓"),
    fullscreen: button(t("viewer.fullscreen"), "⤢"),
    pageInput,
    pageTotal,
    zoom,
    custom,
    findInput,
    findStatus,
  };

  const findForm = el("form", { class: "pdf-find", role: "search" }, findInput, controls.findPrev, controls.findNext, findStatus);
  const toolbar = el(
    "div",
    { class: "pdf-toolbar", role: "toolbar", "aria-label": t("viewer.toolbar") },
    el("div", { class: "pdf-group" }, controls.prev, el("label", { class: "pdf-page" }, pageInput, pageTotal), controls.next),
    el("div", { class: "pdf-group" }, controls.zoomOut, zoom, controls.zoomIn),
    findForm,
    el(
      "div",
      { class: "pdf-group pdf-group-end" },
      controls.fullscreen,
      el("a", { class: "btn btn-icon", href: url, target: "_blank", rel: "noopener", "aria-label": t("viewer.openOriginal"), title: t("viewer.openOriginal") }, "↗"),
    ),
  );
  return { toolbar, controls, findForm };
}

async function openDocument(root, url) {
  const stage = root.querySelector("[data-viewer-stage]");
  const placeholder = root.querySelector("[data-viewer-placeholder]");
  root._session?.destroy();

  const progress = el("p", { class: "pdf-progress", role: "status" }, t("viewer.loading", { percent: "" }));
  stage.replaceChildren(progress);
  stage.hidden = false;
  placeholder.hidden = true;

  let task;
  const session = {
    destroy() {
      task?.destroy();
    },
  };
  root._session = session;

  try {
    const { pdfjsLib, viewer } = await loadLibraries(root.dataset.pdfjsBase, root.dataset.viewerCss);
    if (root._session !== session) return;
    const base = root.dataset.pdfjsBase;
    const { toolbar, controls, findForm } = buildToolbar(url);
    const pages = el("div", { class: "pdfViewer" });
    const container = el("div", { class: "pdf-container", tabindex: "0" }, pages);
    const frame = el("div", { class: "pdf-frame" }, container);

    const eventBus = new viewer.EventBus();
    const linkService = new viewer.PDFLinkService({ eventBus });
    const findController = new viewer.PDFFindController({ eventBus, linkService });
    const pdfViewer = new viewer.PDFViewer({
      container,
      viewer: pages,
      eventBus,
      linkService,
      findController,
      annotationMode: pdfjsLib.AnnotationMode.ENABLE,
      annotationEditorMode: pdfjsLib.AnnotationEditorType.DISABLE,
    });
    linkService.setViewer(pdfViewer);

    task = pdfjsLib.getDocument({
      url,
      disableRange: true,
      isEvalSupported: false,
      enableXfa: false,
      cMapUrl: `${base}cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${base}standard_fonts/`,
      wasmUrl: `${base}wasm/`,
      iccUrl: `${base}iccs/`,
    });
    task.onProgress = ({ loaded, total }) => {
      if (total) progress.textContent = t("viewer.loading", { percent: `${Math.min(100, Math.round((loaded / total) * 100))}%` });
    };
    const doc = await task.promise;
    if (root._session !== session) return;

    stage.replaceChildren(toolbar, frame);
    pdfViewer.setDocument(doc);
    linkService.setDocument(doc, null);
    controls.pageTotal.textContent = t("viewer.of", { total: doc.numPages });
    controls.pageInput.max = String(doc.numPages);

    const syncZoom = (value) => {
      const known = ZOOM_PRESETS.includes(String(value));
      controls.custom.hidden = known;
      if (!known) {
        controls.custom.textContent = `${Math.round(pdfViewer.currentScale * 100)}%`;
        controls.zoom.value = "custom";
      } else controls.zoom.value = String(value);
    };

    eventBus.on("pagesinit", () => {
      pdfViewer.currentScaleValue = "page-width";
    });
    eventBus.on("pagechanging", ({ pageNumber }) => {
      controls.pageInput.value = String(pageNumber);
      controls.prev.disabled = pageNumber <= 1;
      controls.next.disabled = pageNumber >= doc.numPages;
    });
    eventBus.on("scalechanging", ({ presetValue, scale }) => syncZoom(presetValue || String(scale)));
    eventBus.on("updatefindmatchescount", ({ matchesCount }) => {
      controls.findStatus.textContent = matchesCount.total ? t("viewer.matches", matchesCount) : "";
    });
    eventBus.on("updatefindcontrolstate", ({ state, matchesCount }) => {
      if (state === 1) controls.findStatus.textContent = t("viewer.noMatch");
      else if (matchesCount?.total) controls.findStatus.textContent = t("viewer.matches", matchesCount);
    });

    const goTo = (n) => {
      pdfViewer.currentPageNumber = Math.max(1, Math.min(doc.numPages, n));
    };
    controls.prev.addEventListener("click", () => goTo(pdfViewer.currentPageNumber - 1));
    controls.next.addEventListener("click", () => goTo(pdfViewer.currentPageNumber + 1));
    controls.pageInput.addEventListener("change", () => goTo(Number(controls.pageInput.value) || 1));
    controls.zoomIn.addEventListener("click", () => pdfViewer.increaseScale());
    controls.zoomOut.addEventListener("click", () => pdfViewer.decreaseScale());
    controls.zoom.addEventListener("change", () => {
      if (controls.zoom.value !== "custom") pdfViewer.currentScaleValue = controls.zoom.value;
    });

    const find = (findPrevious, type) =>
      eventBus.dispatch("find", {
        source: null,
        type,
        query: controls.findInput.value,
        caseSensitive: false,
        entireWord: false,
        highlightAll: true,
        findPrevious,
        matchDiacritics: false,
      });
    findForm.addEventListener("submit", (event) => {
      event.preventDefault();
      find(false, "again");
    });
    controls.findInput.addEventListener("input", () => find(false, ""));
    controls.findNext.addEventListener("click", () => find(false, "again"));
    controls.findPrev.addEventListener("click", () => find(true, "again"));

    controls.fullscreen.addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else root.requestFullscreen?.().catch(() => {});
    });
    container.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        goTo(pdfViewer.currentPageNumber + 1);
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        goTo(pdfViewer.currentPageNumber - 1);
      }
    });

    session.destroy = () => {
      task.destroy();
      pdfViewer.setDocument(null);
    };
    container.focus({ preventScroll: true });
  } catch (error) {
    if (root._session !== session) return;
    console.error(error);
    stage.replaceChildren(
      el(
        "div",
        { class: "pdf-error", role: "alert" },
        el("p", {}, t("viewer.error")),
        el("a", { class: "btn btn-primary", href: url, target: "_blank", rel: "noopener" }, t("viewer.openOriginal")),
      ),
    );
  }
}

export function initPdfViewers() {
  for (const root of document.querySelectorAll("[data-pdf-viewer]")) {
    const load = root.querySelector("[data-viewer-load]");
    const tabs = [...root.querySelectorAll("[data-doc-url]")];
    const current = root.querySelector("[data-doc-current]");
    const openLink = root.querySelector("[data-doc-open]");
    let url = tabs[0]?.dataset.docUrl || openLink.getAttribute("href");

    load.hidden = false;
    load.addEventListener("click", () => openDocument(root, url));

    for (const tab of tabs) {
      tab.addEventListener("click", () => {
        for (const other of tabs) other.setAttribute("aria-selected", String(other === tab));
        url = tab.dataset.docUrl;
        current.textContent = tab.dataset.docLabel;
        openLink.setAttribute("href", url);
        if (!root.querySelector("[data-viewer-stage]").hidden) openDocument(root, url);
      });
    }
  }
}
