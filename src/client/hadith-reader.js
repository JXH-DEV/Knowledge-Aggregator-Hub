import { cleanText } from "../lib/text.mjs";
import { copyText, el, fetchJsonMirrored, flash, scrollToHash, storage, t } from "./lib/dom.js";

const PREFS_KEY = "kutubhane:hadith";
const prefs = storage.get(PREFS_KEY, {});

const anchorId = (n) => `h${String(n).replace(/\./g, "-")}`;

function renderHadith(entry) {
  const id = anchorId(entry.n);
  const copy = el("button", { type: "button", class: "ayah-copy", "aria-label": t("hadith.copyHadith", { n: entry.n }) }, "#");
  copy.addEventListener("click", async () => {
    if (await copyText(`${location.origin}${location.pathname}#${id}`)) flash(copy, "✓");
  });
  const ref = entry.reference ? t("hadith.reference", entry.reference) : null;
  return el(
    "article",
    { class: "hadith", id },
    el(
      "header",
      { class: "ayah-head" },
      el("a", { class: "ayah-ref", href: `#${id}` }, t("hadith.hadithLabel", { n: entry.n })),
      ref ? el("span", { class: "hadith-ref muted" }, ref) : null,
      copy,
    ),
    entry.ar ? el("p", { class: "hadith-ar", lang: "ar", dir: "rtl" }, entry.ar) : null,
    entry.en ? el("p", { class: "hadith-en", lang: "en" }, entry.en) : el("p", { class: "hadith-en muted" }, t("hadith.noEnglish")),
    entry.grades?.length
      ? el(
          "ul",
          { class: "grades", "aria-label": t("hadith.grade") },
          entry.grades.map((g) => el("li", {}, el("span", { class: "grade-value" }, g.grade), g.name ? ` · ${g.name}` : "")),
        )
      : null,
  );
}

export function initHadithReader() {
  const root = document.getElementById("hadith-reader");
  const toolbar = document.querySelector("[data-reader-toolbar]");
  const showAr = toolbar.querySelector("#show-ar");
  showAr.checked = prefs.showAr !== false;
  let scale = typeof prefs.scale === "number" ? prefs.scale : 1;

  const applyDisplay = () => {
    root.classList.toggle("hide-ar", !showAr.checked);
    root.style.setProperty("--reader-scale", String(scale));
  };

  async function load() {
    root.setAttribute("aria-busy", "true");
    try {
      const [en, ar] = await Promise.allSettled([fetchJsonMirrored(root.dataset.enUrl), fetchJsonMirrored(root.dataset.arUrl)]);
      if (en.status !== "fulfilled") throw en.reason;
      const arabic = new Map(ar.status === "fulfilled" ? ar.value.hadiths.map((h) => [h.hadithnumber, h.text]) : []);
      const entries = en.value.hadiths.map((h) => ({
        n: h.hadithnumber,
        en: cleanText(h.text),
        ar: cleanText(arabic.get(h.hadithnumber) || ""),
        grades: (h.grades || []).filter((g) => g.grade),
        reference: h.reference?.book ? h.reference : null,
      }));
      root.replaceChildren(...(entries.length ? entries.map(renderHadith) : [el("p", { class: "reader-status" }, t("hadith.empty"))]));
      scrollToHash();
    } catch (error) {
      console.error(error);
      const retry = el("button", { type: "button", class: "btn btn-primary" }, t("hadith.retry"));
      retry.addEventListener("click", load);
      root.replaceChildren(el("div", { class: "reader-error", role: "alert" }, el("p", {}, t("hadith.error")), retry));
    } finally {
      root.setAttribute("aria-busy", "false");
    }
  }

  showAr.addEventListener("change", () => {
    prefs.showAr = showAr.checked;
    storage.set(PREFS_KEY, prefs);
    applyDisplay();
  });
  toolbar.addEventListener("click", (event) => {
    const step = event.target.closest("[data-font]");
    if (!step) return;
    scale = Math.min(1.6, Math.max(0.8, Math.round((scale + Number(step.dataset.font) * 0.1) * 10) / 10));
    prefs.scale = scale;
    storage.set(PREFS_KEY, prefs);
    applyDisplay();
  });
  addEventListener("hashchange", scrollToHash);

  toolbar.hidden = false;
  applyDisplay();
  load();
}
