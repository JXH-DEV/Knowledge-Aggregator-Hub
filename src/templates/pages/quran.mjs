import { html } from "../../lib/html.mjs";
import { pageHead } from "../components.mjs";

const surahName = (ctx, s) => (ctx.lang === "sq" ? s.sq : s.en);

export function quranIndexPage(ctx) {
  const { t, r, data } = ctx;
  const body = html`<div class="wrap">
  ${pageHead(ctx, { eyebrow: t("nav.read"), title: t("quran.indexTitle"), ar: "القرآن الكريم", intro: t("quran.indexIntro") })}
  <div class="filters filters-compact" data-list-filter hidden>
    <label class="sr-only" for="surah-q">${t("quran.filterLabel")}</label>
    <input id="surah-q" type="search" autocomplete="off" placeholder="${t("quran.filterPlaceholder")}" data-list-filter-input>
  </div>
  <ol class="surah-grid" data-list>
    ${data.surahs.map((s) => html`<li data-list-item data-search="${[s.n, s.en, s.sq, s.meaning, s.ar].join(" ").toLowerCase()}">
      <a class="surah-card" href="${r("surah", { n: s.n })}">
        <span class="surah-n">${s.n}</span>
        <span class="surah-names">
          <span class="surah-name">${surahName(ctx, s)}</span>
          <span class="surah-meta">${ctx.lang === "en" ? `${s.meaning} · ` : ""}${t("quran.ayahs", { n: s.ayahs })} · ${t(`quran.${s.place}`)}</span>
        </span>
        <span class="surah-ar" lang="ar" dir="rtl">${s.ar}</span>
      </a>
    </li>`)}
  </ol>
  <p class="muted small">${t("quran.sourcesNote")}</p>
</div>`;
  return {
    title: t("quran.indexTitle"),
    description: t("quran.indexIntro"),
    section: "readQuran",
    crumbs: [{ label: t("quran.indexTitle") }],
    body,
  };
}

function translationSelect(ctx, id, label) {
  const { t, data } = ctx;
  const groups = ["en", "sq"].map((lang) => ({ lang, items: data.translations.filter((tr) => tr.lang === lang) }));
  return html`<label class="control">
  <span class="control-label">${label}</span>
  <select id="${id}" data-tr-select>
    <option value="">${t("quran.none")}</option>
    ${groups.map((g) => html`<optgroup label="${t(`langNames.${g.lang}`)}">${g.items.map((tr) => html`<option value="${tr.id}">${tr.name}</option>`)}</optgroup>`)}
  </select>
</label>`;
}

export function surahPage(ctx, { n }) {
  const { t, r, data, lang } = ctx;
  const s = data.surahs[n - 1];
  const prev = data.surahs[n - 2];
  const next = data.surahs[n];
  const name = surahName(ctx, s);
  const pager = html`<nav class="pager" aria-label="${t("quran.pagerLabel")}">
  ${prev ? html`<a class="pager-prev" href="${r("surah", { n: prev.n })}" rel="prev"><span aria-hidden="true">←</span> ${prev.n}. ${surahName(ctx, prev)}</a>` : html`<span></span>`}
  ${next ? html`<a class="pager-next" href="${r("surah", { n: next.n })}" rel="next">${next.n}. ${surahName(ctx, next)} <span aria-hidden="true">→</span></a>` : html`<span></span>`}
</nav>`;

  const defaults = lang === "sq" ? ["albanian_nahi", "english_saheeh"] : ["english_saheeh", "albanian_nahi"];
  const body = html`<div class="wrap reader-page">
  <header class="surah-head">
    <p class="eyebrow">${t("quran.surah")} ${s.n} · ${t(`quran.${s.place}`)} · ${t("quran.ayahs", { n: s.ayahs })}</p>
    <h1>${s.n}. ${name}</h1>
    <p class="surah-head-ar" lang="ar" dir="rtl">سورة ${s.ar}</p>
    ${lang === "en" ? html`<p class="muted">${s.meaning}</p>` : html`<p class="muted" lang="en">${s.en} · ${s.meaning}</p>`}
  </header>

  <div class="reader-toolbar" data-reader-toolbar hidden>
    ${translationSelect(ctx, "tr1", t("quran.translation1"))}
    ${translationSelect(ctx, "tr2", t("quran.translation2"))}
    <label class="check"><input type="checkbox" id="show-ar" checked> ${t("quran.arabic")}</label>
    <label class="check"><input type="checkbox" id="show-notes"> ${t("quran.footnotes")}</label>
    <span class="font-size" role="group" aria-label="${t("quran.fontSize")}">
      <button type="button" class="btn btn-icon" data-font="-1" aria-label="${t("quran.smaller")}">A−</button>
      <button type="button" class="btn btn-icon" data-font="1" aria-label="${t("quran.larger")}">A+</button>
    </span>
  </div>

  ${s.n !== 1 && s.n !== 9 ? html`<p class="bismillah" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>` : ""}

  <div id="quran-reader" class="reader" data-surah="${s.n}" data-ayahs="${s.ayahs}" data-default-tr="${defaults.join(",")}" aria-live="polite" aria-busy="true">
    <p class="reader-status" data-reader-status>${t("quran.loading")}</p>
    <noscript><p class="reader-status">${t("quran.noscript")} <a href="https://quranenc.com/en/browse/english_saheeh/${s.n}">QuranEnc</a></p></noscript>
  </div>
  <p class="reader-sources muted small" data-reader-sources></p>
  ${pager}
</div>`;

  return {
    title: `${s.n}. ${name}`,
    description: t("quran.surahDescription", { name, ar: s.ar, n: s.ayahs }),
    section: "readQuran",
    crumbs: [{ label: t("quran.indexTitle"), href: r("quranIndex") }, { label: `${s.n}. ${name}` }],
    body,
    bodyClass: "page-reader",
    client: { translations: data.translations },
  };
}
