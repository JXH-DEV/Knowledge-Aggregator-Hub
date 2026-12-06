import { html } from "../../lib/html.mjs";
import { num, pageHead } from "../components.mjs";

const HADITH_CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";

const titleLang = (ctx) => (ctx.lang === "en" ? null : "en");

export function hadithIndexPage(ctx) {
  const { t, r, data } = ctx;
  const body = html`<div class="wrap">
  ${pageHead(ctx, { eyebrow: t("nav.read"), title: t("hadith.indexTitle"), ar: "كتب الحديث", intro: t("hadith.indexIntro") })}
  <div class="card-grid card-grid-2">
    ${data.collections.map((c) => html`<a class="collection-card" href="${r("collection", { col: c.key })}">
      <span class="collection-ar" lang="ar" dir="rtl">${c.name.ar}</span>
      <span class="collection-title">${c.name[ctx.lang]}</span>
      <span class="collection-meta">${t("hadith.chapters", { n: num(ctx, c.sections.length) })} · ${t("hadith.hadiths", { n: num(ctx, c.total) })}</span>
    </a>`)}
  </div>
  <p class="muted small">${t("hadith.sourcesNote")}</p>
</div>`;
  return {
    title: t("hadith.indexTitle"),
    description: t("hadith.indexIntro"),
    section: "readHadith",
    crumbs: [{ label: t("hadith.indexTitle") }],
    body,
  };
}

export function collectionPage(ctx, { col }) {
  const { t, r, data } = ctx;
  const c = data.collections.find((x) => x.key === col);
  const book = data.catalog.books.find((b) => b.id === c.bookId);
  const body = html`<div class="wrap">
  ${pageHead(ctx, {
    eyebrow: t("hadith.indexTitle"),
    title: c.name[ctx.lang],
    ar: c.name.ar,
    intro: book ? book.desc[ctx.lang] : null,
    extra: html`<p class="inline-links">${book ? html`<a href="${r("book", { id: book.id })}">${t("hadith.aboutBook")} <span aria-hidden="true">→</span></a>` : ""}<span class="muted">${t("hadith.chapters", { n: num(ctx, c.sections.length) })} · ${t("hadith.hadiths", { n: num(ctx, c.total) })}</span></p>`,
  })}
  ${ctx.lang !== "en" ? html`<p class="muted small">${t("hadith.titlesNote")}</p>` : ""}
  <div class="filters filters-compact" data-list-filter hidden>
    <label class="sr-only" for="chapter-q">${t("hadith.filterLabel")}</label>
    <input id="chapter-q" type="search" autocomplete="off" placeholder="${t("hadith.filterPlaceholder")}" data-list-filter-input>
  </div>
  <ol class="chapter-list" data-list>
    ${c.sections.map((s) => html`<li data-list-item data-search="${`${s.n} ${s.title}`.toLowerCase()}">
      <a class="chapter-link" href="${r("section", { col: c.key, sec: s.n })}">
        <span class="chapter-n">${s.n}</span>
        <span class="chapter-title"${titleLang(ctx) ? html` lang="en"` : ""}>${s.title}</span>
        <span class="chapter-range">${t("hadith.range", { first: s.first, last: s.last })}</span>
      </a>
    </li>`)}
  </ol>
</div>`;
  return {
    title: c.name[ctx.lang],
    description: t("hadith.collectionDescription", { name: c.name[ctx.lang], n: c.sections.length }),
    section: "readHadith",
    crumbs: [{ label: t("hadith.indexTitle"), href: r("hadithIndex") }, { label: c.name[ctx.lang] }],
    body,
  };
}

export function sectionPage(ctx, { col, sec }) {
  const { t, r, data } = ctx;
  const c = data.collections.find((x) => x.key === col);
  const index = c.sections.findIndex((s) => s.n === sec);
  const s = c.sections[index];
  const prev = c.sections[index - 1];
  const next = c.sections[index + 1];
  const en = titleLang(ctx) ? html` lang="en"` : "";
  const pager = html`<nav class="pager" aria-label="${t("hadith.pagerLabel")}">
  ${prev ? html`<a class="pager-prev" href="${r("section", { col, sec: prev.n })}" rel="prev"><span aria-hidden="true">←</span> ${prev.n}. <span${en}>${prev.title}</span></a>` : html`<span></span>`}
  ${next ? html`<a class="pager-next" href="${r("section", { col, sec: next.n })}" rel="next">${next.n}. <span${en}>${next.title}</span> <span aria-hidden="true">→</span></a>` : html`<span></span>`}
</nav>`;

  const body = html`<div class="wrap reader-page">
  <header class="surah-head">
    <p class="eyebrow">${c.name[ctx.lang]} · ${t("hadith.chapter")} ${s.n} · ${t("hadith.range", { first: s.first, last: s.last })}</p>
    <h1><span${en}>${s.title}</span></h1>
    <p class="surah-head-ar" lang="ar" dir="rtl">${c.name.ar}</p>
  </header>
  <div class="reader-toolbar" data-reader-toolbar hidden>
    <label class="check"><input type="checkbox" id="show-ar" checked> ${t("hadith.showArabic")}</label>
    <span class="font-size" role="group" aria-label="${t("quran.fontSize")}">
      <button type="button" class="btn btn-icon" data-font="-1" aria-label="${t("quran.smaller")}">A−</button>
      <button type="button" class="btn btn-icon" data-font="1" aria-label="${t("quran.larger")}">A+</button>
    </span>
  </div>
  <div id="hadith-reader" class="reader" data-en-url="${HADITH_CDN}/${c.editions.en}/sections/${s.n}.min.json" data-ar-url="${HADITH_CDN}/${c.editions.ar}/sections/${s.n}.min.json" aria-live="polite" aria-busy="true">
    <p class="reader-status" data-reader-status>${t("hadith.loading")}</p>
    <noscript><p class="reader-status">${t("hadith.noscript")}</p></noscript>
  </div>
  <p class="reader-sources muted small">${t("hadith.sources")}</p>
  ${pager}
</div>`;

  return {
    title: `${s.title} · ${c.name[ctx.lang]}`,
    description: t("hadith.sectionDescription", { title: s.title, name: c.name[ctx.lang], first: s.first, last: s.last }),
    section: "readHadith",
    crumbs: [
      { label: t("hadith.indexTitle"), href: r("hadithIndex") },
      { label: c.name[ctx.lang], href: r("collection", { col }) },
      { label: `${s.n}. ${s.title}` },
    ],
    body,
    bodyClass: "page-reader",
  };
}
