import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { translator, formatDate } from "../src/lib/i18n.mjs";
import { fold } from "../src/lib/text.mjs";
import { validate } from "../src/lib/validate.mjs";
import { alternates, CATEGORIES, LANGS, route } from "../src/routes.mjs";
import { layout } from "../src/templates/layout.mjs";
import { bookPage } from "../src/templates/pages/book.mjs";
import { collectionPage, hadithIndexPage, sectionPage } from "../src/templates/pages/hadith.mjs";
import { homePage } from "../src/templates/pages/home.mjs";
import { aboutPage, apisPage, notFoundBody, openDataPage, searchPage, translatePage } from "../src/templates/pages/info.mjs";
import { booksPage, categoryPage } from "../src/templates/pages/listing.mjs";
import { quranIndexPage, surahPage } from "../src/templates/pages/quran.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const started = Date.now();

const readText = (path) => readFileSync(join(root, path), "utf8");
const readJson = (path) => JSON.parse(readText(path));
const write = (path, contents) => {
  const target = join(dist, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
};
const writeJson = (path, value) => write(path, `${JSON.stringify(value, null, 2)}\n`);
const hash = (contents) => createHash("sha256").update(contents).digest("hex").slice(0, 10);
const webPath = (absolute) => `/${relative(dist, absolute).split("\\").join("/")}`;

// on Netlify, URL is the primary address (the custom domain if there is one)
const netlifyUrl = process.env.NETLIFY === "true" ? process.env.URL : "";
const site = (process.env.SITE_URL || netlifyUrl || "").replace(/\/+$/, "");

const data = {
  catalog: readJson("data/catalog.json"),
  glossary: readJson("data/glossary.json"),
  surahs: readJson("data/quran/surahs.json"),
  collections: readJson("data/hadith/collections.json"),
  translations: readJson("data/quran/translations.json"),
};
const strings = Object.fromEntries(LANGS.map((lang) => [lang, readJson(`src/i18n/${lang}.json`)]));

const problems = validate({ ...data, i18n: strings });
if (problems.length) {
  console.error(`The data has ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

// hashed file names, so /assets/* can be cached for a year
const bundle = await esbuild.build({
  absWorkingDir: root,
  entryPoints: { main: "src/client/main.js", styles: "src/client/styles.css", viewer: "src/client/viewer.css" },
  outdir: join(dist, "assets"),
  bundle: true,
  splitting: true,
  format: "esm",
  target: ["es2022"],
  minify: true,
  sourcemap: "linked",
  legalComments: "linked",
  entryNames: "[name].[hash]",
  chunkNames: "chunks/[name].[hash]",
  assetNames: "media/[name].[hash]",
  loader: { ".woff2": "file", ".svg": "file", ".gif": "file" },
  publicPath: "/assets",
  metafile: true,
  logLevel: "warning",
});
const outputs = Object.entries(bundle.metafile.outputs).map(([path, info]) => ({ path: webPath(join(root, path)), info }));
const entry = (source) => outputs.find((o) => o.info.entryPoint === source && !o.path.endsWith(".map"))?.path;
const assetFor = (source) => outputs.find((o) => o.info.inputs?.[source] && !o.path.endsWith(".map") && !o.info.entryPoint)?.path;

const pdfjsVersion = JSON.parse(readText("node_modules/pdfjs-dist/package.json")).version;
const pdfjsBase = `/assets/pdfjs/${pdfjsVersion}/`;
for (const part of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  cpSync(join(root, "node_modules/pdfjs-dist", part), join(dist, pdfjsBase, part), { recursive: true });
}
cpSync(join(root, "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"), join(dist, pdfjsBase, "pdf.worker.min.mjs"));
cpSync(join(root, "node_modules/pdfjs-dist/LICENSE"), join(dist, pdfjsBase, "LICENSE"));
for (const font of ["alegreya", "alegreyasans", "amiri", "ibmplexmono"]) {
  cpSync(join(root, `src/static/fonts/OFL-${font}.txt`), join(dist, `assets/fonts/OFL-${font}.txt`));
}
cpSync(join(root, "src/static/favicon.svg"), join(dist, "favicon.svg"));

const assets = {
  js: entry("src/client/main.js"),
  css: entry("src/client/styles.css"),
  viewerCss: entry("src/client/viewer.css"),
  preload: ["src/static/fonts/alegreya-sans-400-latin.woff2", "src/static/fonts/alegreya-700-latin.woff2"].map(assetFor).filter(Boolean),
  pdfjsBase,
  searchIndex: {},
};

// search index, one per language
for (const lang of LANGS) {
  const t = translator(strings[lang]);
  const r = (key, params) => route(lang, key, params);
  const items = [
    ...data.catalog.books.map((b) => ({
      type: "book",
      title: b.title[lang],
      ar: b.ar || undefined,
      sub: b.author || t(`sub.${b.sub}`),
      url: r("book", { id: b.id }),
      t: fold(`${b.title.en} ${b.title.sq}`),
      k: fold([b.author, b.translator, b.ar, b.desc.en, b.desc.sq, t(`sub.${b.sub}`), b.madhhab && t(`schools.${b.madhhab}`)].filter(Boolean).join(" ")),
    })),
    ...data.surahs.map((s) => ({
      type: "surah",
      title: `${s.n}. ${lang === "sq" ? s.sq : s.en}`,
      ar: s.ar,
      sub: lang === "en" ? s.meaning : s.en,
      url: r("surah", { n: s.n }),
      t: fold(`${s.n} ${s.en} ${s.sq} ${s.en.replace(/^(al|an|at|ash|as|ad|ar|az)-/i, "")}`),
      k: fold(`${s.meaning} ${s.ar} surah sure sura`),
    })),
    ...data.collections.map((c) => ({
      type: "collection",
      title: c.name[lang],
      ar: c.name.ar,
      url: r("collection", { col: c.key }),
      t: fold(`${c.name.en} ${c.name.sq}`),
      k: fold(`${c.key} ${c.name.ar} hadith`),
    })),
    ...data.collections.flatMap((c) =>
      c.sections.map((s) => ({
        type: "section",
        title: s.title,
        sub: `${c.name[lang]} · ${s.n}`,
        url: r("section", { col: c.key, sec: s.n }),
        t: fold(s.title),
        k: fold(`${c.name.en} ${c.name.sq} ${c.key}`),
      })),
    ),
    ...[
      ["books", "books.title"],
      ["quranIndex", "quran.indexTitle"],
      ["hadithIndex", "hadith.indexTitle"],
      ["apis", "apis.title"],
      ["openData", "own.title"],
      ["translate", "translate.title"],
      ["about", "about.title"],
    ].map(([key, label]) => ({ type: "page", title: t(label), url: r(key), t: fold(t(label)), k: fold(key) })),
  ];
  const json = JSON.stringify({ items });
  const path = `/assets/search-index.${lang}.${hash(json)}.json`;
  write(path, json);
  assets.searchIndex[lang] = path;
}

// pages
const RENDERERS = {
  home: homePage,
  books: booksPage,
  category: categoryPage,
  book: bookPage,
  quranIndex: quranIndexPage,
  surah: surahPage,
  hadithIndex: hadithIndexPage,
  collection: collectionPage,
  section: sectionPage,
  apis: apisPage,
  openData: openDataPage,
  translate: translatePage,
  about: aboutPage,
  search: searchPage,
};

const specs = [
  { key: "home" },
  { key: "books" },
  ...CATEGORIES.map((cat) => ({ key: "category", params: { cat } })),
  ...data.catalog.books.map((b) => ({ key: "book", params: { id: b.id } })),
  { key: "quranIndex" },
  ...data.surahs.map((s) => ({ key: "surah", params: { n: s.n } })),
  { key: "hadithIndex" },
  ...data.collections.map((c) => ({ key: "collection", params: { col: c.key } })),
  ...data.collections.flatMap((c) => c.sections.map((s) => ({ key: "section", params: { col: c.key, sec: s.n } }))),
  { key: "apis" },
  { key: "openData" },
  { key: "translate" },
  { key: "about" },
  { key: "search" },
];

const contexts = Object.fromEntries(
  LANGS.map((lang) => {
    const t = translator(strings[lang]);
    return [lang, { lang, t, r: (key, params) => route(lang, key, params), site, assets, data, verified: formatDate(data.catalog.verified, t("locale")) }];
  }),
);

const sitemap = [];
let pageCount = 0;
for (const lang of LANGS) {
  const ctx = contexts[lang];
  for (const { key, params = {} } of specs) {
    const page = RENDERERS[key](ctx, params);
    const path = route(lang, key, params);
    const alts = alternates(key, params);
    write(join(path, "index.html"), layout(ctx, { ...page, path, alternates: alts }));
    pageCount += 1;
    if (!page.robots?.startsWith("noindex")) sitemap.push({ path, alts });
  }
}

write(
  "404.html",
  layout(contexts.en, {
    title: contexts.en.t("notFound.title"),
    robots: "noindex",
    body: notFoundBody(contexts.en, Object.fromEntries(LANGS.map((l) => [l, contexts[l].t])), LANGS),
  }),
);

// static json api
const books = data.catalog.books;
const meta = { name: data.catalog.name, version: data.catalog.version, verified: data.catalog.verified };
const list = (items) => ({ ...meta, count: items.length, books: items });
writeJson("api/v1/catalog.json", data.catalog);
writeJson("api/v1/books.json", list(books));
for (const book of books) writeJson(`api/v1/books/${book.id}.json`, { ...meta, book });
for (const cat of CATEGORIES) writeJson(`api/v1/categories/${cat}.json`, list(books.filter((b) => b.cat === cat)));
writeJson("api/v1/albanian.json", list(books.filter((b) => b.sq === "available")));
writeJson("api/v1/to-translate.json", list(books.filter((b) => b.sq === "needed" || b.sq === "in_progress")));
writeJson("api/v1/apis.json", { ...meta, count: data.catalog.apis.length, apis: data.catalog.apis });
writeJson("api/v1/index.json", {
  ...meta,
  endpoints: [
    { path: "/api/v1/catalog.json", description: "Books, APIs and licence labels" },
    { path: "/api/v1/books.json", description: "All books" },
    { path: "/api/v1/books/{id}.json", description: "One book by id" },
    { path: "/api/v1/categories/{quran|hadith|fiqh}.json", description: "Books in one category" },
    { path: "/api/v1/albanian.json", description: "Books with an Albanian edition" },
    { path: "/api/v1/to-translate.json", description: "Books still waiting for an Albanian edition" },
    { path: "/api/v1/apis.json", description: "External Qur'an, hadith and library APIs" },
  ],
});

// robots.txt + sitemap
write("robots.txt", `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ""}`);
if (site) {
  const urls = sitemap
    .map(
      ({ path, alts }) => `  <url>
    <loc>${site}${path}</loc>
    <lastmod>${data.catalog.verified}</lastmod>
${alts.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${site}${a.path}"/>`).join("\n")}
  </url>`,
    )
    .join("\n");
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
}

// _headers for Netlify; connect-src gets every host the pages fetch from
const headerConfig = readJson("headers.json");
const origins = new Set(["https://quranenc.com", "https://api.alquran.cloud", "https://cdn.jsdelivr.net", "https://raw.githubusercontent.com"]);
for (const a of data.catalog.apis) for (const e of a.endpoints) if (!/\{/.test(e.url)) origins.add(new URL(e.url).origin);
for (const b of books) for (const l of b.links) if (l.t === "pdf" && /d1\.islamhouse\.com/.test(l.url)) origins.add(new URL(l.url).origin);
const csp = { ...headerConfig.contentSecurityPolicy };
csp["connect-src"] = [...csp["connect-src"], ...[...origins].sort()];
const cspValue = Object.entries(csp)
  .map(([directive, sources]) => [directive, ...sources].join(" "))
  .join("; ");
const rules = [{ path: "/*", name: "Content-Security-Policy", value: cspValue }, ...headerConfig.headers];
write(
  "_headers",
  [...new Set(rules.map((r) => r.path))]
    .map((path) => [path, ...rules.filter((r) => r.path === path).map((r) => `  ${r.name}: ${r.value}`)].join("\n"))
    .join("\n") + "\n",
);

const count = (fn) => books.filter(fn).length;
console.log(
  [
    `built ${pageCount} pages in ${((Date.now() - started) / 1000).toFixed(1)}s`,
    `${books.length} books, ${count((b) => b.sq === "available")} in Albanian`,
    site ? `site: ${site}` : "SITE_URL not set, skipped canonical links and sitemap",
  ].join(", "),
);
