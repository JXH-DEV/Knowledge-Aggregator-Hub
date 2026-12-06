import { html } from "../lib/html.mjs";
import { fold, formatNumber } from "../lib/text.mjs";

const LINK_ORDER = { pdf: 0, web: 1, api: 2 };
const SCHOOLS = ["hanafi", "maliki", "shafii", "hanbali"];
const GROUP_ARABIC = { quran: "القرآن", hadith: "الحديث", fiqh: "الفقه" };
export const groupArabic = (cat) => GROUP_ARABIC[cat];

export const sortLinks = (links) => [...links].sort((a, b) => LINK_ORDER[a.t] - LINK_ORDER[b.t]);
const hasPdf = (b) => b.links.some((l) => l.t === "pdf");

const bookSearchText = (b, ctx) =>
  fold([b.title.en, b.title.sq, b.author, b.translator, b.ar, b.desc.en, b.desc.sq, b.madhhab && ctx.t(`schools.${b.madhhab}`)].filter(Boolean).join(" "));

export function licenseChip(ctx, license) {
  return html`<span class="chip chip-${license}">${ctx.t(`license.${license}`)}</span>`;
}

export function sqChip(ctx, status) {
  if (!["available", "needed", "in_progress"].includes(status)) return "";
  return html`<span class="chip chip-sq-${status}">${ctx.t(`sqStatus.${status}`)}</span>`;
}

export function linkPill(l) {
  const lang = html`<span class="lk-lang${l.lang === "sq" ? " is-sq" : ""}">${l.lang.toUpperCase()}</span>`;
  let label;
  if (l.t === "pdf") {
    label = html`<span class="lk-type">PDF</span>${l.part ? ` ${l.part}` : ""}${l.size ? html` <span class="lk-size">${l.size}</span>` : ""}`;
  } else if (l.t === "api") {
    label = html`<span class="lk-type">API</span> ${l.host}`;
  } else {
    label = html`${l.host} <span aria-hidden="true">↗</span>`;
  }
  return html`<a class="lk lk-${l.t}" href="${l.url}" rel="noopener" target="_blank">${label}${lang}</a>`;
}

export function byline(ctx, b) {
  if (!b.author && !b.translator) return "";
  return html`<p class="byline">${b.author || ""}${b.translator
    ? html`<span class="byline-tr">${b.author ? " · " : ""}${ctx.t("book.translatorShort")} ${b.translator}</span>`
    : ""}</p>`;
}

// the data-* attributes are what client/filters.js filters on
export function bookRow(ctx, b, { headingTag = "h3" } = {}) {
  const { t, r, lang } = ctx;
  const title = b.title[lang];
  const other = lang === "en" ? b.title.sq : b.title.en;
  const otherLang = lang === "en" ? "sq" : "en";
  const href = r("book", { id: b.id });
  const kicker = html`${t(`sub.${b.sub}`)}${b.madhhab ? html` · <span class="kicker-school">${t(`schools.${b.madhhab}`)}</span>` : ""}${b.year ? ` · ${b.year}` : ""}`;
  const heading = headingTag === "h4" ? html`<h4><a class="book-title" href="${href}">${title}</a></h4>` : html`<h3><a class="book-title" href="${href}">${title}</a></h3>`;
  return html`<article class="book-row" data-book data-cat="${b.cat}" data-sub="${b.sub}" data-school="${b.madhhab || ""}" data-sq="${b.sq}" data-license="${b.license}" data-pdf="${hasPdf(b) ? "1" : "0"}" data-search="${bookSearchText(b, ctx)}">
  <div class="book-row-main">
    <p class="kicker">${kicker}</p>
    ${heading}
    ${other && other !== title ? html`<p class="alt-title" lang="${otherLang}">${other}</p>` : ""}
    ${byline(ctx, b)}
    <p class="desc">${b.desc[lang]}</p>
    <div class="links">
      <a class="lk lk-open" href="${href}">${readable(b) ? t("book.openRead") : t("book.openDetails")} <span aria-hidden="true">→</span></a>
      ${sortLinks(b.links).map(linkPill)}
    </div>
  </div>
  <div class="rubric">
    ${b.ar ? html`<p class="rubric-ar" lang="ar" dir="rtl">${b.ar}</p>` : ""}
    <div class="chips">${licenseChip(ctx, b.license)}${sqChip(ctx, b.sq)}</div>
  </div>
</article>`;
}

const readable = (b) => Boolean(b.reader) || b.links.some((l) => isViewablePdf(l) || archiveId(l));

export const isViewablePdf = (l) => l.t === "pdf" && /^https:\/\/d1\.islamhouse\.com\//.test(l.url);

export function archiveId(l) {
  const match = /^https:\/\/archive\.org\/(?:details|download)\/([^/?#]+)/.exec(l.url);
  return match ? match[1] : null;
}

// covers are plain CSS: every book gets one and nothing is hotlinked
export function cover(ctx, b, { size = "md" } = {}) {
  const sub = ctx.t(`sub.${b.sub}`);
  return html`<div class="cover cover-${b.cat} cover-${size}" aria-hidden="true">
  <span class="cover-frame">
    ${b.ar ? html`<span class="cover-ar" lang="ar" dir="rtl">${b.ar}</span>` : html`<span class="cover-ar" lang="ar" dir="rtl">${GROUP_ARABIC[b.cat]}</span>`}
    <span class="cover-title">${b.title[ctx.lang]}</span>
    <span class="cover-sub">${sub}</span>
  </span>
</div>`;
}

export function bookCard(ctx, b) {
  return html`<a class="book-card" href="${ctx.r("book", { id: b.id })}">
  ${cover(ctx, b, { size: "sm" })}
  <span class="book-card-body">
    <span class="book-card-title">${b.title[ctx.lang]}</span>
    ${b.author ? html`<span class="book-card-meta">${b.author}</span>` : ""}
    <span class="chips">${sqChip(ctx, b.sq)}</span>
  </span>
</a>`;
}

export function filtersForm(ctx, { tabKey, tabs, showSchool = true, total }) {
  const { t } = ctx;
  return html`<form class="filters" id="filters" role="search" aria-label="${t("index.filtersLabel")}" data-tab-key="${tabKey}" hidden>
  <div class="filter-row tabs" role="group" aria-label="${t("index.tabsLabel")}">
    ${tabs.map((tab) => html`<button type="button" class="tab" data-tab="${tab.value}" aria-pressed="${String(tab.value === "all")}">${tab.label} <span class="tab-n">${tab.count}</span></button>`)}
  </div>
  <div class="filter-row">
    <div class="search">
      <label class="sr-only" for="q">${t("index.searchLabel")}</label>
      <input id="q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="${t("index.searchPlaceholder")}">
    </div>
    ${showSchool
      ? html`<label class="sr-only" for="school">${t("index.schoolLabel")}</label>
    <select id="school" name="school">
      <option value="">${t("index.allSchools")}</option>
      ${SCHOOLS.map((s) => html`<option value="${s}">${t(`schools.${s}`)}</option>`)}
    </select>`
      : ""}
    <label class="sr-only" for="sq">${t("index.sqLabel")}</label>
    <select id="sq" name="sq">
      <option value="">${t("index.sqAll")}</option>
      <option value="available">${t("index.sqAvailable")}</option>
      <option value="needed">${t("index.sqNeeded")}</option>
    </select>
  </div>
  <div class="filter-row">
    <label class="check"><input type="checkbox" id="pd" name="pd"> ${t("index.pdOnly")}</label>
    <label class="check"><input type="checkbox" id="pdf" name="pdf"> ${t("index.pdfOnly")}</label>
  </div>
</form>
<p class="result-line" id="result-line" aria-live="polite">${t("index.showing", { shown: total, total })}</p>`;
}

export function emptyState(ctx) {
  return html`<div class="empty" id="empty" hidden>
  <p>${ctx.t("index.empty")}</p>
  <button type="button" class="btn" id="reset">${ctx.t("index.reset")}</button>
</div>`;
}

export function endpointRow(ctx, { label, url, runnable, copyValue }) {
  const { t } = ctx;
  const placeholder = /\{[A-Za-z_]+\}/.test(url);
  return html`<li class="ep">
  <div class="ep-row">
    <span class="ep-label">${label}</span>
    <span class="ep-actions">
      ${runnable && !placeholder ? html`<button type="button" class="btn btn-primary" data-run="${url}" hidden>${t("actions.run")}</button>` : ""}
      <button type="button" class="btn" data-copy="${copyValue || url}" hidden>${t("actions.copy")}</button>
      ${!placeholder ? html`<a class="btn" href="${url}" target="_blank" rel="noopener">${t("actions.open")} <span aria-hidden="true">↗</span></a>` : ""}
    </span>
    <code class="ep-url"><span class="ep-method">GET</span>${url}</code>
  </div>
</li>`;
}

export function apiCard(ctx, a) {
  const { t, lang } = ctx;
  return html`<article class="api" id="api-${a.id}" data-api-cat="${a.cat}">
  <div class="api-top">
    <h2 class="api-name">${a.name}</h2>
    <div class="tags">
      ${a.auth === "none" ? html`<span class="tag tag-ok">${t("apis.noKey")}</span>` : html`<span class="tag tag-key">${t("apis.needsKey")}</span>`}
      ${a.cors ? html`<span class="tag">${t("apis.cors")} ✓</span>` : ""}
      <span class="tag">${a.format}</span>
      ${a.langs.map((l) => html`<span class="tag tag-lang${l === "sq" ? " is-sq" : ""}">${l.toUpperCase()}</span>`)}
    </div>
    <a class="api-docs" href="${a.docs}" target="_blank" rel="noopener">${t("apis.docs")} <span aria-hidden="true">↗</span></a>
  </div>
  <p class="api-base">${a.base}</p>
  <p>${a.desc[lang]}</p>
  ${a.sqNote ? html`<p class="api-sq">${t("apis.albanian")} <code>${a.sqNote}</code></p>` : ""}
  ${a.keyHow ? html`<p class="api-key">${a.keyHow[lang]}</p>` : ""}
  <ul class="eps">
    ${a.endpoints.map((e) => endpointRow(ctx, { label: e.label[lang], url: e.url, runnable: e.run !== false && a.auth === "none" }))}
  </ul>
</article>`;
}

export function pageHead(ctx, { eyebrow, title, intro, ar, id = "page-title", extra = "" }) {
  return html`<header class="page-head">
  ${eyebrow ? html`<p class="eyebrow">${eyebrow}</p>` : ""}
  <h1 id="${id}">${title}${ar ? html` <span class="h1-ar" lang="ar" dir="rtl">${ar}</span>` : ""}</h1>
  ${intro ? html`<p class="page-intro">${intro}</p>` : ""}
  ${extra}
</header>`;
}

export function progressBar(ctx, { done, total, label }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return html`<div class="progress">
  <div class="progress-track"><span class="progress-fill progress-${Math.round(pct / 5) * 5}"></span></div>
  <p class="progress-label">${label} <strong>${pct}%</strong></p>
</div>`;
}

export const num = (ctx, n) => formatNumber(n, ctx.t("locale"));

