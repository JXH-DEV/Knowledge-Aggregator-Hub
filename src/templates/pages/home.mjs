import { html } from "../../lib/html.mjs";
import { CATEGORIES } from "../../routes.mjs";
import { bookCard, groupArabic, num, progressBar } from "../components.mjs";

export function homePage(ctx) {
  const { t, r, data } = ctx;
  const { books, apis } = data.catalog;
  const albanian = books.filter((b) => b.sq === "available");
  const needsOne = books.filter((b) => b.sq !== "na");
  const sectionCount = data.collections.reduce((n, c) => n + c.sections.length, 0);
  // round-robin over the categories, otherwise the shelf is all Qur'an translations
  const queues = CATEGORIES.map((cat) => albanian.filter((b) => b.cat === cat && b.sub !== "data"));
  const shelf = [];
  while (shelf.length < 8 && queues.some((q) => q.length)) {
    for (const queue of queues) if (queue.length && shelf.length < 8) shelf.push(queue.shift());
  }

  const body = html`<section class="hero">
  <div class="wrap">
    <h1 class="hero-title">Kutubhane <span class="hero-ar" lang="ar" dir="rtl">كتبخانه</span></h1>
    <p class="hero-lede">${t("home.lede")}</p>
    <form class="hero-search" action="${r("search")}" method="get" role="search">
      <label class="sr-only" for="home-q">${t("nav.searchLabel")}</label>
      <input id="home-q" name="q" type="search" autocomplete="off" placeholder="${t("home.searchPlaceholder")}">
      <button class="btn btn-primary" type="submit">${t("nav.search")}</button>
    </form>
    <ul class="stats">
      <li><strong>${num(ctx, books.length)}</strong> ${t("stats.books")}</li>
      <li><strong>${num(ctx, albanian.length)}</strong> ${t("stats.albanian")}</li>
      <li><strong>${num(ctx, books.filter((b) => b.license === "pd").length)}</strong> ${t("stats.pd")}</li>
      <li><strong>${num(ctx, apis.length)}</strong> ${t("stats.apis")}</li>
    </ul>
  </div>
</section>

<section class="block" aria-labelledby="cats-title">
  <div class="wrap">
    <h2 id="cats-title" class="section-title">${t("home.libraryTitle")}</h2>
    <div class="card-grid card-grid-3">
      ${CATEGORIES.map((cat) => html`<a class="cat-card cat-${cat}" href="${r("category", { cat })}">
        <span class="cat-card-ar" lang="ar" dir="rtl">${groupArabic(cat)}</span>
        <span class="cat-card-title">${t(`groups.${cat}`)}</span>
        <span class="cat-card-text">${t(`home.catText.${cat}`)}</span>
        <span class="cat-card-count">${t("home.booksCount", { n: books.filter((b) => b.cat === cat).length })}</span>
      </a>`)}
    </div>
  </div>
</section>

<section class="block" aria-labelledby="read-title">
  <div class="wrap">
    <h2 id="read-title" class="section-title">${t("home.readTitle")}</h2>
    <div class="card-grid card-grid-2">
      <a class="read-card" href="${r("quranIndex")}">
        <span class="read-card-ar" lang="ar" dir="rtl">القرآن الكريم</span>
        <span class="read-card-title">${t("home.readQuranTitle")}</span>
        <span class="read-card-text">${t("home.readQuranText")}</span>
      </a>
      <a class="read-card" href="${r("hadithIndex")}">
        <span class="read-card-ar" lang="ar" dir="rtl">كتب الحديث</span>
        <span class="read-card-title">${t("home.readHadithTitle")}</span>
        <span class="read-card-text">${t("home.readHadithText", { collections: data.collections.length, chapters: num(ctx, sectionCount) })}</span>
      </a>
    </div>
  </div>
</section>

<section class="block" aria-labelledby="shelf-title">
  <div class="wrap">
    <div class="section-head">
      <h2 id="shelf-title" class="section-title">${t("home.shelfTitle")}</h2>
      <a href="${r("books")}?sq=available">${t("home.shelfMore", { n: albanian.length })} <span aria-hidden="true">→</span></a>
    </div>
    <div class="card-grid card-grid-4">${shelf.map((b) => bookCard(ctx, b))}</div>
  </div>
</section>

<section class="block" aria-labelledby="progress-title">
  <div class="wrap two-col">
    <div class="panel panel-pad">
      <h2 id="progress-title" class="section-title">${t("home.progressTitle")}</h2>
      ${progressBar(ctx, { done: albanian.length, total: needsOne.length, label: t("home.progressText", { done: albanian.length, total: needsOne.length }) })}
      <p><a href="${r("translate")}">${t("home.progressLink")} <span aria-hidden="true">→</span></a></p>
    </div>
    <div class="panel panel-pad">
      <h2 class="section-title">${t("home.devTitle")}</h2>
      <p>${t("home.devText")}</p>
      <p class="inline-links"><a href="${r("apis")}">${t("nav.apis")} <span aria-hidden="true">→</span></a><a href="${r("openData")}">${t("nav.openData")} <span aria-hidden="true">→</span></a></p>
    </div>
  </div>
</section>`;

  return {
    title: null,
    description: t("site.description"),
    section: "home",
    body,
    jsonLd: ctx.site
      ? {
          "@type": "WebSite",
          name: "Kutubhane",
          url: ctx.site + r("home"),
          inLanguage: ctx.lang,
          potentialAction: {
            "@type": "SearchAction",
            target: `${ctx.site}${r("search")}?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }
      : null,
  };
}
