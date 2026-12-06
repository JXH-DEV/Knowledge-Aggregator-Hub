import { html } from "../../lib/html.mjs";
import { CATEGORIES } from "../../routes.mjs";
import { bookRow, emptyState, filtersForm, groupArabic, pageHead } from "../components.mjs";

const SUB_ORDER = {
  quran: ["translation", "tafsir", "study", "data"],
  hadith: ["collection", "selection", "ahkam", "sciences"],
  fiqh: ["classical", "usul", "compendium", "maxims", "manual"],
};

function group(ctx, { key, title, ar, books }) {
  return html`<section class="group" data-group="${key}" aria-labelledby="group-${key}">
  <h2 class="group-title" id="group-${key}">${title}${ar ? html` <span class="group-ar" lang="ar" dir="rtl">${ar}</span>` : ""}<span class="group-n">${books.length}</span></h2>
  ${books.map((b) => bookRow(ctx, b))}
</section>`;
}

export function categoryPage(ctx, { cat }) {
  const { t, r, data } = ctx;
  const books = data.catalog.books.filter((b) => b.cat === cat);
  const subs = SUB_ORDER[cat].filter((s) => books.some((b) => b.sub === s));
  const tabs = [
    { value: "all", label: t("cats.all"), count: books.length },
    ...subs.map((s) => ({ value: s, label: t(`sub.${s}`), count: books.filter((b) => b.sub === s).length })),
  ];
  const reader =
    cat === "quran"
      ? html`<a class="callout callout-link" href="${r("quranIndex")}"><strong>${t("category.readerQuran")}</strong> ${t("category.readerQuranText")} <span aria-hidden="true">→</span></a>`
      : cat === "hadith"
        ? html`<a class="callout callout-link" href="${r("hadithIndex")}"><strong>${t("category.readerHadith")}</strong> ${t("category.readerHadithText")} <span aria-hidden="true">→</span></a>`
        : "";

  const body = html`<div class="wrap">
  ${pageHead(ctx, { eyebrow: t("nav.library"), title: t(`groups.${cat}`), ar: groupArabic(cat), intro: t(`category.intro.${cat}`) })}
  ${reader}
  ${filtersForm(ctx, { tabKey: "sub", tabs, showSchool: cat !== "quran", total: books.length })}
  ${subs.map((s) => group(ctx, { key: s, title: t(`sub.${s}`), books: books.filter((b) => b.sub === s) }))}
  ${emptyState(ctx)}
</div>`;

  return {
    title: t(`groups.${cat}`),
    description: t(`category.intro.${cat}`),
    section: cat,
    crumbs: [{ label: t(`groups.${cat}`) }],
    body,
  };
}

export function booksPage(ctx) {
  const { t, data } = ctx;
  const books = data.catalog.books;
  const tabs = [
    { value: "all", label: t("cats.all"), count: books.length },
    ...CATEGORIES.map((c) => ({ value: c, label: t(`cats.${c}`), count: books.filter((b) => b.cat === c).length })),
  ];
  const body = html`<div class="wrap">
  ${pageHead(ctx, { eyebrow: t("nav.library"), title: t("books.title"), intro: t("books.intro") })}
  ${filtersForm(ctx, { tabKey: "cat", tabs, total: books.length })}
  ${CATEGORIES.map((cat) => group(ctx, { key: cat, title: t(`groups.${cat}`), ar: groupArabic(cat), books: books.filter((b) => b.cat === cat) }))}
  ${emptyState(ctx)}
</div>`;
  return {
    title: t("books.title"),
    description: t("books.intro"),
    section: "books",
    crumbs: [{ label: t("books.title") }],
    body,
  };
}
