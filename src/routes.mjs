export const LANGS = ["en", "sq"];
export const CATEGORIES = ["quran", "hadith", "fiqh"];

const SLUGS = {
  en: {
    quran: "quran",
    hadith: "hadith",
    fiqh: "fiqh",
    books: "books",
    read: "read",
    readQuran: "quran",
    readHadith: "hadith",
    apis: "apis",
    openData: "open-data",
    translate: "translate",
    about: "about",
    search: "search",
  },
  sq: {
    quran: "kurani",
    hadith: "hadithi",
    fiqh: "fikhu",
    books: "libra",
    read: "lexo",
    readQuran: "kurani",
    readHadith: "hadithi",
    apis: "api",
    openData: "te-dhena",
    translate: "perkthimi",
    about: "rreth",
    search: "kerko",
  },
};

const prefix = (lang) => (lang === "en" ? "" : `/${lang}`);
const path = (lang, ...segments) => `${prefix(lang)}/${segments.filter(Boolean).join("/")}${segments.length ? "/" : ""}`;

const BUILDERS = {
  home: (lang) => `${prefix(lang)}/`,
  category: (lang, { cat }) => path(lang, SLUGS[lang][cat]),
  books: (lang) => path(lang, SLUGS[lang].books),
  book: (lang, { id }) => path(lang, SLUGS[lang].books, id),
  quranIndex: (lang) => path(lang, SLUGS[lang].read, SLUGS[lang].readQuran),
  surah: (lang, { n }) => path(lang, SLUGS[lang].read, SLUGS[lang].readQuran, String(n)),
  hadithIndex: (lang) => path(lang, SLUGS[lang].read, SLUGS[lang].readHadith),
  collection: (lang, { col }) => path(lang, SLUGS[lang].read, SLUGS[lang].readHadith, col),
  section: (lang, { col, sec }) => path(lang, SLUGS[lang].read, SLUGS[lang].readHadith, col, String(sec)),
  apis: (lang) => path(lang, SLUGS[lang].apis),
  openData: (lang) => path(lang, SLUGS[lang].openData),
  translate: (lang) => path(lang, SLUGS[lang].translate),
  about: (lang) => path(lang, SLUGS[lang].about),
  search: (lang) => path(lang, SLUGS[lang].search),
};

export const ROUTE_KEYS = Object.keys(BUILDERS);

// route("sq", "book", { id: "bukhari" }) -> "/sq/libra/bukhari/"
export function route(lang, key, params = {}) {
  const build = BUILDERS[key];
  if (!build) throw new Error(`Unknown route "${key}"`);
  if (!LANGS.includes(lang)) throw new Error(`Unknown language "${lang}"`);
  return build(lang, params);
}

export const alternates = (key, params) => LANGS.map((lang) => ({ lang, path: route(lang, key, params) }));
