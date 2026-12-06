import { copyText, el, fetchJson, flash, getPageData, scrollToHash, storage, t, toArabicDigits } from "./lib/dom.js";

const QURANENC = "https://quranenc.com/api/v1/translation/sura";
const ALQURAN = "https://api.alquran.cloud/v1/surah";
const PREFS_KEY = "kutubhane:quran";
const ARABIC_EDITION = "quran-uthmani";

const prefs = storage.get(PREFS_KEY, {});
const savePrefs = () => storage.set(PREFS_KEY, prefs);

async function fromQuranEnc(id, surah) {
  const { result } = await fetchJson(`${QURANENC}/${id}/${surah}`, { timeout: 12000 });
  if (!Array.isArray(result) || !result.length) throw new Error("empty QuranEnc response");
  return new Map(result.map((a) => [Number(a.aya), { ar: a.arabic_text, text: a.translation, notes: a.footnotes }]));
}

async function fromAlQuran(editions, surah) {
  const { data } = await fetchJson(`${ALQURAN}/${surah}/editions/${editions.join(",")}`, { timeout: 15000 });
  const out = {};
  for (const edition of data) {
    out[edition.edition.identifier] = new Map(edition.ayahs.map((a) => [a.numberInSurah, a.text]));
  }
  return out;
}

// alquran.cloud puts the basmala inside ayah 1 (except surahs 1 and 9); the page already shows it
function stripBasmala(text, surah, aya) {
  if (surah === 1 || surah === 9 || aya !== 1) return text;
  const words = text.replace(/^\uFEFF/, "").split(" ");
  return words[0]?.startsWith("بِسْمِ") ? words.slice(4).join(" ") : text;
}

// QuranEnc first; whatever fails (or isn't on QuranEnc) comes from AlQuran Cloud
async function loadSurah(surah, selected) {
  const columns = [];
  let arabic = null;
  let usedFallback = false;
  const alquranNeeded = [];

  const quranEnc = selected.filter((tr) => tr.source === "quranenc");
  const results = await Promise.allSettled(quranEnc.map((tr) => fromQuranEnc(tr.id, surah)));
  quranEnc.forEach((tr, i) => {
    const result = results[i];
    if (result.status === "fulfilled") {
      columns.push({ tr, name: tr.name, source: "QuranEnc", ayahs: new Map([...result.value].map(([n, a]) => [n, { text: a.text, notes: a.notes }])) });
      arabic ??= new Map([...result.value].map(([n, a]) => [n, a.ar]));
    } else {
      usedFallback = true;
      alquranNeeded.push({ tr, edition: tr.fallback });
    }
  });
  for (const tr of selected.filter((x) => x.source === "alquran")) alquranNeeded.push({ tr, edition: tr.id });

  const editions = [...new Set(alquranNeeded.map((x) => x.edition).filter(Boolean))];
  if (!arabic) editions.push(ARABIC_EDITION);
  if (editions.length) {
    const fetched = await fromAlQuran(editions, surah);
    if (!arabic) arabic = fetched[ARABIC_EDITION] ? new Map([...fetched[ARABIC_EDITION]].map(([n, text]) => [n, stripBasmala(text, surah, n)])) : null;
    for (const { tr, edition } of alquranNeeded) {
      const ayahs = fetched[edition];
      if (!ayahs) continue;
      // the fallback can be a different translator, so label it by what's actually shown
      const name = edition === tr.id ? tr.name : tr.fallbackName || edition;
      columns.push({ tr, name, source: "AlQuran Cloud", ayahs: new Map([...ayahs].map(([n, text]) => [n, { text, notes: "" }])) });
    }
  }
  columns.sort((a, b) => selected.indexOf(a.tr) - selected.indexOf(b.tr));
  return { arabic, columns, usedFallback };
}

function withNoteMarkers(text) {
  return String(text)
    .split(/(\[\d+\])/)
    .filter(Boolean)
    .map((part) => (/^\[\d+\]$/.test(part) ? el("sup", { class: "fn-ref" }, part.slice(1, -1)) : part));
}

function renderAyah(surah, n, arabic, columns) {
  const id = `a${n}`;
  const ref = `${surah}:${n}`;
  const copy = el("button", { type: "button", class: "ayah-copy", "aria-label": t("quran.copyAyah", { ref }) }, "#");
  copy.addEventListener("click", async () => {
    const url = `${location.origin}${location.pathname}${location.search}#${id}`;
    if (await copyText(url)) flash(copy, "✓");
  });
  return el(
    "article",
    { class: "ayah", id },
    el("header", { class: "ayah-head" }, el("a", { class: "ayah-ref", href: `#${id}` }, ref), copy),
    arabic?.get(n) ? el("p", { class: "ayah-ar", lang: "ar", dir: "rtl" }, arabic.get(n), " ", el("span", { class: "ayah-end" }, `﴿${toArabicDigits(n)}﴾`)) : null,
    columns.map(({ tr, name, ayahs }) => {
      const a = ayahs.get(n);
      if (!a) return null;
      return el(
        "div",
        { class: "ayah-tr", lang: tr.lang },
        columns.length > 1 ? el("p", { class: "tr-name" }, name) : null,
        el("p", { class: "tr-text" }, withNoteMarkers(a.text)),
        a.notes ? el("div", { class: "ayah-notes" }, el("p", { class: "ayah-notes-title" }, t("quran.notes")), a.notes.split(/(?=\[\d+\])/).map((note) => el("p", {}, note.trim()))) : null,
      );
    }),
  );
}

export function initQuranReader() {
  const root = document.getElementById("quran-reader");
  const loadingText = root.querySelector("[data-reader-status]").textContent;
  const sources = document.querySelector("[data-reader-sources]");
  const toolbar = document.querySelector("[data-reader-toolbar]");
  const surah = Number(root.dataset.surah);
  const count = Number(root.dataset.ayahs);
  const translations = getPageData().translations;
  const byId = new Map(translations.map((tr) => [tr.id, tr]));
  const [default1, default2] = root.dataset.defaultTr.split(",");

  const tr1 = toolbar.querySelector("#tr1");
  const tr2 = toolbar.querySelector("#tr2");
  const showAr = toolbar.querySelector("#show-ar");
  const showNotes = toolbar.querySelector("#show-notes");

  const requested = new URLSearchParams(location.search).get("tr");
  tr1.value = byId.has(requested) ? requested : byId.has(prefs.tr1) ? prefs.tr1 : default1;
  tr2.value = prefs.tr2 === "" ? "" : byId.has(prefs.tr2) ? prefs.tr2 : default2;
  if (tr2.value === tr1.value) tr2.value = tr1.value === default1 ? default2 : default1;
  showAr.checked = prefs.showAr !== false;
  showNotes.checked = prefs.showNotes === true;
  let scale = typeof prefs.scale === "number" ? prefs.scale : 1;

  const applyDisplay = () => {
    root.classList.toggle("hide-ar", !showAr.checked);
    root.classList.toggle("hide-notes", !showNotes.checked);
    root.style.setProperty("--reader-scale", String(scale));
  };

  async function load() {
    const selected = [tr1.value, tr2.value].filter(Boolean).map((id) => byId.get(id));
    root.setAttribute("aria-busy", "true");
    root.replaceChildren(el("p", { class: "reader-status" }, loadingText));
    try {
      const { arabic, columns, usedFallback } = await loadSurah(surah, selected);
      const fragment = document.createDocumentFragment();
      for (let n = 1; n <= count; n += 1) fragment.append(renderAyah(surah, n, arabic, columns));
      root.replaceChildren(fragment);
      const named = columns.map((c) => `${c.source}: ${c.name}`);
      sources.textContent = [t("quran.sources", { sources: [...new Set(named)].join("; ") || "AlQuran Cloud" }), usedFallback ? t("quran.fallback") : ""].join(" ").trim();
      scrollToHash();
    } catch (error) {
      console.error(error);
      const retry = el("button", { type: "button", class: "btn btn-primary" }, t("quran.retry"));
      retry.addEventListener("click", load);
      root.replaceChildren(el("div", { class: "reader-error", role: "alert" }, el("p", {}, t("quran.error")), retry));
    } finally {
      root.setAttribute("aria-busy", "false");
    }
  }

  tr1.addEventListener("change", () => {
    prefs.tr1 = tr1.value;
    savePrefs();
    load();
  });
  tr2.addEventListener("change", () => {
    prefs.tr2 = tr2.value;
    savePrefs();
    load();
  });
  showAr.addEventListener("change", () => {
    prefs.showAr = showAr.checked;
    savePrefs();
    applyDisplay();
  });
  showNotes.addEventListener("change", () => {
    prefs.showNotes = showNotes.checked;
    savePrefs();
    applyDisplay();
  });
  toolbar.addEventListener("click", (event) => {
    const step = event.target.closest("[data-font]");
    if (!step) return;
    scale = Math.min(1.6, Math.max(0.8, Math.round((scale + Number(step.dataset.font) * 0.1) * 10) / 10));
    prefs.scale = scale;
    savePrefs();
    applyDisplay();
  });
  addEventListener("hashchange", scrollToHash);

  toolbar.hidden = false;
  applyDisplay();
  load();
}
