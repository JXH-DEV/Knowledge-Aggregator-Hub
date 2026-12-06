import { html } from "../../lib/html.mjs";
import { apiCard, endpointRow, licenseChip, pageHead, progressBar } from "../components.mjs";

const OWN_ENDPOINTS = [
  { path: "/api/v1/index.json", label: "index" },
  { path: "/api/v1/catalog.json", label: "catalog" },
  { path: "/api/v1/books.json", label: "books" },
  { path: "/api/v1/books/{id}.json", example: "/api/v1/books/bukhari.json", label: "book" },
  { path: "/api/v1/categories/quran.json", label: "quran" },
  { path: "/api/v1/categories/hadith.json", label: "hadith" },
  { path: "/api/v1/categories/fiqh.json", label: "fiqh" },
  { path: "/api/v1/albanian.json", label: "albanian" },
  { path: "/api/v1/to-translate.json", label: "toTranslate" },
  { path: "/api/v1/apis.json", label: "apis" },
];

export function apisPage(ctx) {
  const { t, data } = ctx;
  const apis = data.catalog.apis;
  const count = (cat) => apis.filter((a) => cat === "all" || a.cat === cat).length;
  const body = html`<div class="wrap">
  ${pageHead(ctx, { eyebrow: t("footer.developers"), title: t("apis.title"), intro: t("apis.intro") })}
  <div class="filters filters-compact tabs" id="api-tabs" role="group" aria-label="${t("apis.filterLabel")}" hidden>
    ${["all", "quran", "hadith", "library"].map((c) => html`<button type="button" class="tab" data-api-cat="${c}" aria-pressed="${String(c === "all")}">${t(`cats.${c}`)} <span class="tab-n">${count(c)}</span></button>`)}
  </div>
  <div class="api-grid">${apis.map((a) => apiCard(ctx, a))}</div>
</div>`;
  return { title: t("apis.title"), description: t("apis.intro"), section: "apis", crumbs: [{ label: t("apis.title") }], body };
}

export function openDataPage(ctx) {
  const { t, site } = ctx;
  const body = html`<div class="wrap">
  ${pageHead(ctx, { eyebrow: t("footer.developers"), title: t("own.title"), intro: t("own.intro") })}
  <div class="panel">
    <ul class="eps eps-flush">
      ${OWN_ENDPOINTS.map((e) => {
        const url = e.example || e.path;
        return endpointRow(ctx, { label: t(`own.endpoints.${e.label}`), url, runnable: true, copyValue: site ? site + url : url });
      })}
    </ul>
  </div>
  <h2 class="section-title spaced">${t("own.shapeTitle")}</h2>
  <p>${t("own.shapeText")}</p>
  <pre class="code-block"><code>{
  "id": "bulugh",
  "cat": "hadith",
  "sub": "ahkam",
  "title": { "en": "Bulugh al-Maram", "sq": "Bulugul Meram" },
  "ar": "بلوغ المرام من أدلة الأحكام",
  "license": "free",
  "sq": "needed",
  "links": [{ "t": "pdf", "lang": "en", "url": "https://…", "size": "25.3 MB" }]
}</code></pre>
</div>`;
  return { title: t("own.title"), description: t("own.intro"), section: "apis", crumbs: [{ label: t("own.title") }], body };
}

export function translatePage(ctx) {
  const { t, r, data } = ctx;
  const books = data.catalog.books;
  const done = books.filter((b) => b.sq === "available");
  const relevant = books.filter((b) => b.sq !== "na");
  const queue = books
    .filter((b) => b.sq === "needed" || b.sq === "in_progress")
    .sort((a, b) => (a.license === "pd" ? 0 : 1) - (b.license === "pd" ? 0 : 1));
  const body = html`<div class="wrap">
  ${pageHead(ctx, { eyebrow: t("translate.eyebrow"), title: t("translate.title"), intro: t("translate.intro") })}
  ${progressBar(ctx, { done: done.length, total: relevant.length, label: t("home.progressText", { done: done.length, total: relevant.length }) })}
  <div class="two-col spaced">
    <ol class="steps">
      ${t("translate.steps").map((step) => html`<li>${step}</li>`)}
    </ol>
    <div>
      <h2 class="section-title">${t("translate.glossary")}</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th scope="col">${t("translate.colEn")}</th><th scope="col">${t("translate.colSq")}</th><th scope="col" class="col-ar">${t("translate.colAr")}</th></tr></thead>
          <tbody>
            ${data.glossary.map((g) => html`<tr><td lang="en">${g.en}</td><td class="term-sq" lang="sq">${g.sq}</td><td class="term-ar" lang="ar" dir="rtl">${g.ar}</td></tr>`)}
          </tbody>
        </table>
      </div>
    </div>
  </div>
  <h2 class="section-title spaced" id="queue">${t("translate.queueTitle", { n: queue.length })}</h2>
  <p class="muted">${t("translate.queueIntro")}</p>
  <div class="table-wrap">
    <table class="queue">
      <thead><tr><th scope="col">${t("translate.colBook")}</th><th scope="col">${t("translate.colCategory")}</th><th scope="col">${t("translate.colLicense")}</th></tr></thead>
      <tbody>
        ${queue.map((b) => html`<tr>
          <td><a href="${r("book", { id: b.id })}">${b.title[ctx.lang]}</a>${b.author ? html`<br><span class="muted small">${b.author}</span>` : ""}</td>
          <td>${t(`cats.${b.cat}`)} · ${t(`sub.${b.sub}`)}</td>
          <td>${licenseChip(ctx, b.license)}</td>
        </tr>`)}
      </tbody>
    </table>
  </div>
  <p class="muted small">${t("translate.queueApi")} <a href="/api/v1/to-translate.json"><code>/api/v1/to-translate.json</code></a></p>
</div>`;
  return { title: t("translate.title"), description: t("translate.intro"), section: "translate", crumbs: [{ label: t("translate.title") }], body };
}

export function aboutPage(ctx) {
  const { t } = ctx;
  const body = html`<div class="wrap prose-wrap">
  ${pageHead(ctx, { title: t("about.title"), intro: t("about.intro") })}
  <div class="prose">
    ${t("about.sections").map(([heading, ...paragraphs]) => html`<h2>${heading}</h2>${paragraphs.map((p) => html`<p>${p}</p>`)}`)}
  </div>
</div>`;
  return { title: t("about.title"), description: t("about.intro"), section: "about", crumbs: [{ label: t("about.title") }], body };
}

export function searchPage(ctx) {
  const { t, assets } = ctx;
  const body = html`<div class="wrap">
  ${pageHead(ctx, { title: t("search.title") })}
  <form class="hero-search" action="" method="get" role="search" data-search-form>
    <label class="sr-only" for="search-q">${t("nav.searchLabel")}</label>
    <input id="search-q" name="q" type="search" autocomplete="off" placeholder="${t("home.searchPlaceholder")}">
    <button class="btn btn-primary" type="submit">${t("nav.search")}</button>
  </form>
  <div id="search-results" class="search-results" data-index="${assets.searchIndex[ctx.lang]}" aria-live="polite">
    <noscript><p>${t("search.noscript")}</p></noscript>
  </div>
</div>`;
  return { title: t("search.title"), description: t("site.description"), section: "search", crumbs: [{ label: t("search.title") }], body, robots: "noindex, follow" };
}

export function notFoundBody(ctx, i18n, langs) {
  return html`<div class="wrap not-found">
  ${langs.map((lang) => {
    const t = i18n[lang];
    return html`<section lang="${lang}">
      ${lang === "en" ? html`<h1>${t("notFound.title")}</h1>` : html`<h2 class="h1-like">${t("notFound.title")}</h2>`}
      <p>${t("notFound.text")}</p>
      <p><a class="btn btn-primary" href="${lang === "en" ? "/" : `/${lang}/`}">${t("notFound.home")}</a></p>
    </section>`;
  })}
</div>`;
}
