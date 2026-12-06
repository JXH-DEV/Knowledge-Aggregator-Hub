import { html, jsonScript, raw, toString } from "../lib/html.mjs";
import { LANGS } from "../routes.mjs";

const NAV = [
  { key: "category", params: { cat: "quran" }, label: "nav.quran", section: "quran" },
  { key: "category", params: { cat: "hadith" }, label: "nav.hadith", section: "hadith" },
  { key: "category", params: { cat: "fiqh" }, label: "nav.fiqh", section: "fiqh" },
  { key: "books", label: "nav.library", section: "books" },
  { key: "quranIndex", label: "nav.readQuran", section: "readQuran", divider: true },
  { key: "hadithIndex", label: "nav.readHadith", section: "readHadith" },
  { key: "apis", label: "nav.apis", section: "apis", divider: true },
  { key: "translate", label: "nav.translate", section: "translate" },
];

function head(ctx, page) {
  const { t, site, assets } = ctx;
  const title = page.title ? `${page.title} · Kutubhane` : t("site.title");
  const description = page.description || t("site.description");
  const canonical = site && page.path ? site + page.path : null;
  const alts = page.alternates || [];
  return html`<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="${page.robots || "index, follow"}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#171b2b" media="(prefers-color-scheme: dark)">
${canonical ? html`<link rel="canonical" href="${canonical}">` : ""}
${site && alts.length
  ? html`${alts.map((a) => html`<link rel="alternate" hreflang="${a.lang}" href="${site + a.path}">
`)}<link rel="alternate" hreflang="x-default" href="${site + alts[0].path}">`
  : ""}
<meta property="og:type" content="${page.ogType || "website"}">
<meta property="og:site_name" content="Kutubhane">
<meta property="og:title" content="${page.title || t("site.title")}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="${t("ogLocale")}">
${canonical ? html`<meta property="og:url" content="${canonical}">` : ""}
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${assets.preload.map((href) => html`<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>
`)}<link rel="stylesheet" href="${assets.css}">
<script type="module" src="${assets.js}"></script>
${page.jsonLd ? html`<script type="application/ld+json">${jsonScript(page.jsonLd)}</script>` : ""}
</head>`;
}

function langSwitch(ctx, page) {
  const alts = page.alternates || LANGS.map((lang) => ({ lang, path: lang === "en" ? "/" : `/${lang}/` }));
  return html`<nav class="lang-switch" aria-label="${ctx.t("nav.language")}">
  ${alts.map((a) => html`<a href="${a.path}" lang="${a.lang}" hreflang="${a.lang}" data-lang-link${a.lang === ctx.lang ? raw(' aria-current="page"') : ""}>${a.lang.toUpperCase()}</a>`)}
</nav>`;
}

function header(ctx, page) {
  const { t, r } = ctx;
  return html`<a class="skip-link" href="#main">${t("skip")}</a>
<header class="site-header">
  <div class="wrap header-top">
    <a class="logo" href="${r("home")}" aria-label="Kutubhane, ${t("nav.home")}">
      <span class="logo-name">Kutubhane</span>
      <span class="logo-ar" lang="ar" dir="rtl" aria-hidden="true">كتبخانه</span>
    </a>
    <form class="header-search" action="${r("search")}" method="get" role="search">
      <label class="sr-only" for="site-q">${t("nav.searchLabel")}</label>
      <input id="site-q" name="q" type="search" autocomplete="off" placeholder="${t("nav.searchPlaceholder")}">
    </form>
    ${langSwitch(ctx, page)}
  </div>
  <nav class="site-nav" aria-label="${t("nav.label")}">
    <div class="wrap">
      <ul>
        ${NAV.map((item) => html`<li${item.divider ? raw(' class="nav-divider"') : ""}><a href="${r(item.key, item.params)}"${page.section === item.section ? raw(' aria-current="page"') : ""}>${t(item.label)}</a></li>`)}
      </ul>
    </div>
  </nav>
</header>`;
}

export function breadcrumbs(ctx, items) {
  if (!items?.length) return "";
  const all = [{ label: ctx.t("nav.home"), href: ctx.r("home") }, ...items];
  return html`<nav class="breadcrumbs" aria-label="${ctx.t("nav.breadcrumb")}">
  <ol>
    ${all.map((item, i) =>
      i === all.length - 1
        ? html`<li aria-current="page">${item.label}</li>`
        : html`<li><a href="${item.href}">${item.label}</a></li>`,
    )}
  </ol>
</nav>`;
}

export function breadcrumbJsonLd(ctx, items) {
  if (!ctx.site || !items?.length) return null;
  const all = [{ label: ctx.t("nav.home"), href: ctx.r("home") }, ...items];
  return {
    "@type": "BreadcrumbList",
    itemListElement: all.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.label,
      ...(item.href ? { item: ctx.site + item.href } : {}),
    })),
  };
}

function footer(ctx) {
  const { t, r } = ctx;
  const columns = [
    ["footer.library", [["category", { cat: "quran" }, "nav.quran"], ["category", { cat: "hadith" }, "nav.hadith"], ["category", { cat: "fiqh" }, "nav.fiqh"], ["books", {}, "footer.allBooks"]]],
    ["footer.read", [["quranIndex", {}, "nav.readQuran"], ["hadithIndex", {}, "nav.readHadith"], ["search", {}, "nav.search"]]],
    ["footer.developers", [["apis", {}, "nav.apis"], ["openData", {}, "nav.openData"]]],
    ["footer.project", [["translate", {}, "nav.translate"], ["about", {}, "nav.about"]]],
  ];
  return html`<footer class="site-footer">
  <div class="wrap">
    <div class="footer-cols">
      ${columns.map(([heading, links]) => html`<div>
        <h2 class="footer-heading">${t(heading)}</h2>
        <ul>${links.map(([key, params, label]) => html`<li><a href="${r(key, params)}">${t(label)}</a></li>`)}</ul>
      </div>`)}
    </div>
    <p>${t("footer.verified", { date: ctx.verified })}</p>
    <p>${t("footer.terms")}</p>
  </div>
</footer>`;
}

export function layout(ctx, page) {
  const crumbsLd = breadcrumbJsonLd(ctx, page.crumbs);
  const graph = [page.jsonLd, crumbsLd].filter(Boolean);
  const jsonLd = graph.length ? { "@context": "https://schema.org", "@graph": graph } : null;
  const doc = html`<!doctype html>
<html lang="${ctx.lang}">
${head(ctx, { ...page, jsonLd })}
<body${page.bodyClass ? raw(` class="${page.bodyClass}"`) : ""}>
${header(ctx, page)}
<main id="main">
${page.crumbs?.length ? html`<div class="wrap">${breadcrumbs(ctx, page.crumbs)}</div>` : ""}
${page.body}
</main>
${footer(ctx)}
<script type="application/json" id="page-data">${jsonScript({ lang: ctx.lang, strings: ctx.t("client"), ...(page.client || {}) })}</script>
</body>
</html>
`;
  return toString(doc);
}
