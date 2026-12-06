import { html } from "../../lib/html.mjs";
import { archiveId, bookCard, byline, cover, isViewablePdf, licenseChip, linkPill, sortLinks, sqChip } from "../components.mjs";

const hostOf = (url) => new URL(url).hostname.replace(/^www\./, "");

function readerLink(ctx, b) {
  if (!b.reader) return null;
  if (b.reader.type === "hadith") return ctx.r("collection", { col: b.reader.collection });
  return `${ctx.r("surah", { n: 1 })}?tr=${encodeURIComponent(b.reader.translation)}`;
}

function related(ctx, b) {
  const others = ctx.data.catalog.books.filter((o) => o.id !== b.id && o.cat === b.cat);
  const score = (o) => (o.sub === b.sub ? 2 : 0) + (b.madhhab && o.madhhab === b.madhhab ? 2 : 0) + (o.sq === "available" ? 1 : 0);
  return others
    .map((o) => ({ o, s: score(o) }))
    .sort((x, y) => y.s - x.s)
    .slice(0, 4)
    .map(({ o }) => o);
}

function pdfViewer(ctx, b) {
  const { t, lang, assets } = ctx;
  const pdfs = b.links.filter(isViewablePdf).sort((x, y) => (x.lang === lang ? 0 : 1) - (y.lang === lang ? 0 : 1));
  if (!pdfs.length) return "";
  const label = (l) => [l.lang.toUpperCase(), l.part, l.size].filter(Boolean).join(" · ");
  const first = pdfs[0];
  return html`<div class="viewer" data-pdf-viewer data-pdfjs-base="${assets.pdfjsBase}" data-viewer-css="${assets.viewerCss}">
  ${pdfs.length > 1
    ? html`<div class="doc-tabs" role="tablist" aria-label="${t("book.documents")}">
    ${pdfs.map((l, i) => html`<button type="button" role="tab" class="doc-tab" aria-selected="${String(i === 0)}" data-doc-url="${l.url}" data-doc-label="${label(l)}">PDF · ${label(l)}</button>`)}
  </div>`
    : ""}
  <div class="viewer-placeholder" data-viewer-placeholder>
    <p class="viewer-doc"><span class="lk-type">PDF</span> <span data-doc-current>${label(first)}</span></p>
    <p class="viewer-note">${t("book.pdfNote", { host: hostOf(first.url) })}</p>
    <div class="viewer-actions">
      <button type="button" class="btn btn-primary" data-viewer-load hidden>${t("book.readHere")}</button>
      <a class="btn" href="${first.url}" target="_blank" rel="noopener" data-doc-open>${t("book.openPdf")} <span aria-hidden="true">↗</span></a>
    </div>
  </div>
  <div class="viewer-stage" data-viewer-stage hidden></div>
</div>`;
}

function scans(ctx, b) {
  const ids = [...new Set(b.links.map(archiveId).filter(Boolean))];
  return ids.map(
    (id) => html`<div class="scan" data-scan="${id}">
  <p class="viewer-doc"><span class="lk-type">${ctx.t("book.scan")}</span> archive.org/${id}</p>
  <p class="viewer-note">${ctx.t("book.scanNote")}</p>
  <div class="viewer-actions">
    <button type="button" class="btn btn-primary" data-scan-load hidden>${ctx.t("book.openScan")}</button>
    <a class="btn" href="https://archive.org/details/${id}" target="_blank" rel="noopener">${ctx.t("book.openArchive")} <span aria-hidden="true">↗</span></a>
  </div>
  <div class="scan-stage" data-scan-stage hidden></div>
</div>`,
  );
}

function readOnline(ctx, b) {
  const web = b.links.filter((l) => l.t === "web" && !archiveId(l) && !/islamhouse\.com/.test(l.url));
  return web.map(
    (l) => html`<a class="callout callout-link" href="${l.url}" target="_blank" rel="noopener"><strong>${ctx.t("book.readAt", { host: l.host })}</strong> ${hostOf(l.url)} <span aria-hidden="true">↗</span></a>`,
  );
}

function albanianNote(ctx, b) {
  const { t, r } = ctx;
  if (b.sq === "available") {
    const sqLinks = b.links.filter((l) => l.lang === "sq");
    return html`<div class="note note-ok">
  <h2 class="note-title">${t("book.sqAvailableTitle")}</h2>
  <p>${t("book.sqAvailableText")}</p>
  ${sqLinks.length ? html`<div class="links">${sortLinks(sqLinks).map(linkPill)}</div>` : ""}
</div>`;
  }
  if (b.sq === "needed" || b.sq === "in_progress") {
    return html`<div class="note note-warn">
  <h2 class="note-title">${t(b.sq === "in_progress" ? "book.sqProgressTitle" : "book.sqNeededTitle")}</h2>
  <p>${t(b.license === "pd" ? "book.sqNeededPd" : "book.sqNeededFree")}</p>
  <p><a href="${r("translate")}">${t("book.translateLink")} <span aria-hidden="true">→</span></a></p>
</div>`;
  }
  return "";
}

export function bookPage(ctx, { id }) {
  const { t, r, lang, data } = ctx;
  const b = data.catalog.books.find((x) => x.id === id);
  const title = b.title[lang];
  const other = lang === "en" ? b.title.sq : b.title.en;
  const readerHref = readerLink(ctx, b);
  const viewer = pdfViewer(ctx, b);
  const scanBlocks = scans(ctx, b);
  const online = !viewer && !scanBlocks.length ? readOnline(ctx, b) : [];
  const facts = [
    ["book.author", b.author],
    ["book.translator", b.translator],
    ["book.year", b.year],
    ["book.category", html`<a href="${r("category", { cat: b.cat })}">${t(`groups.${b.cat}`)}</a> · ${t(`sub.${b.sub}`)}`],
    ["book.school", b.madhhab ? t(`schools.${b.madhhab}`) : null],
    ["book.languages", b.langs.map((l) => t(`langNames.${l}`)).join(", ")],
    ["book.license", licenseChip(ctx, b.license)],
    ["book.albanian", b.sq === "na" ? t("sqStatus.na") : sqChip(ctx, b.sq)],
  ].filter(([, value]) => value != null && value !== "");

  const body = html`<article class="wrap book-page">
  <header class="book-head">
    ${cover(ctx, b, { size: "lg" })}
    <div class="book-head-main">
      <p class="eyebrow">${t(`groups.${b.cat}`)} · ${t(`sub.${b.sub}`)}</p>
      <h1>${title}</h1>
      ${other && other !== title ? html`<p class="alt-title alt-title-lg" lang="${lang === "en" ? "sq" : "en"}">${other}</p>` : ""}
      ${b.ar ? html`<p class="book-ar" lang="ar" dir="rtl">${b.ar}</p>` : ""}
      ${byline(ctx, b)}
      <p class="book-desc">${b.desc[lang]}</p>
      <div class="book-actions">
        ${readerHref ? html`<a class="btn btn-primary" href="${readerHref}">${t("book.readInSite")}</a>` : ""}
        ${viewer ? html`<a class="btn${readerHref ? "" : " btn-primary"}" href="#read">${t("book.readHere")}</a>` : ""}
        ${!viewer && scanBlocks.length ? html`<a class="btn${readerHref ? "" : " btn-primary"}" href="#read">${t("book.openScan")}</a>` : ""}
        <button type="button" class="btn" data-copy="${r("book", { id })}" hidden>${t("book.copyLink")}</button>
      </div>
    </div>
  </header>

  <div class="book-body">
    <div class="book-main">
      ${viewer || scanBlocks.length || online.length || readerHref
        ? html`<section class="read-section" id="read" aria-labelledby="read-title">
        <h2 id="read-title" class="section-title">${t("book.read")}</h2>
        ${readerHref ? html`<a class="callout callout-link" href="${readerHref}"><strong>${t("book.readInSite")}</strong> ${t(b.reader.type === "quran" ? "book.readerQuranText" : "book.readerHadithText")} <span aria-hidden="true">→</span></a>` : ""}
        ${viewer}
        ${scanBlocks}
        ${online}
      </section>`
        : ""}
      <section aria-labelledby="links-title">
        <h2 id="links-title" class="section-title">${t("book.downloads")}</h2>
        <div class="links">${sortLinks(b.links).map(linkPill)}</div>
        <p class="muted small">${t("book.jsonText")} <a href="/api/v1/books/${b.id}.json"><code>/api/v1/books/${b.id}.json</code></a></p>
      </section>
    </div>
    <aside class="book-aside">
      <dl class="facts">
        ${facts.map(([label, value]) => html`<div><dt>${t(label)}</dt><dd>${value}</dd></div>`)}
      </dl>
      ${albanianNote(ctx, b)}
    </aside>
  </div>

  <section class="related" aria-labelledby="related-title">
    <h2 id="related-title" class="section-title">${t("book.related")}</h2>
    <div class="card-grid card-grid-4">${related(ctx, b).map((o) => bookCard(ctx, o))}</div>
  </section>
</article>`;

  return {
    title,
    description: b.desc[lang],
    section: b.cat,
    ogType: "book",
    crumbs: [{ label: t(`groups.${b.cat}`), href: r("category", { cat: b.cat }) }, { label: title }],
    body,
    jsonLd: ctx.site
      ? {
          "@type": "Book",
          name: title,
          alternateName: [other, b.ar].filter(Boolean),
          url: ctx.site + r("book", { id }),
          inLanguage: b.langs,
          isAccessibleForFree: true,
          ...(b.author ? { author: { "@type": "Person", name: b.author } } : {}),
          ...(b.translator ? { translator: { "@type": "Person", name: b.translator } } : {}),
          description: b.desc[lang],
        }
      : null,
  };
}
