import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { validate } from "../src/lib/validate.mjs";
import { alternates, LANGS, route, ROUTE_KEYS } from "../src/routes.mjs";

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const data = {
  catalog: read("data/catalog.json"),
  glossary: read("data/glossary.json"),
  surahs: read("data/quran/surahs.json"),
  collections: read("data/hadith/collections.json"),
  translations: read("data/quran/translations.json"),
  i18n: Object.fromEntries(LANGS.map((lang) => [lang, read(`src/i18n/${lang}.json`)])),
};

describe("data", () => {
  it("passes validation", () => {
    assert.deepEqual(validate(data), []);
  });

  it("reports a broken book", () => {
    const broken = structuredClone(data);
    broken.catalog.books[0].sq = "maybe";
    broken.catalog.books[1].links[0].url = "http://insecure.example";
    broken.catalog.books[2].reader = { type: "hadith", collection: "nope" };
    const problems = validate(broken);
    assert.ok(problems.some((p) => p.includes('unknown sq status "maybe"')));
    assert.ok(problems.some((p) => p.includes("link must be https")));
    assert.ok(problems.some((p) => p.includes('unknown hadith collection "nope"')));
  });

  it("reports a string missing from one language", () => {
    const broken = structuredClone(data);
    delete broken.i18n.sq.book.related;
    assert.ok(validate(broken).some((p) => p.includes('i18n/sq.json: missing "book.related"')));
  });
});

describe("routes", () => {
  const samples = {
    home: {},
    category: { cat: "fiqh" },
    books: {},
    book: { id: "bukhari" },
    quranIndex: {},
    surah: { n: 2 },
    hadithIndex: {},
    collection: { col: "muslim" },
    section: { col: "muslim", sec: 1 },
    apis: {},
    openData: {},
    translate: {},
    about: {},
    search: {},
  };

  it("covers every route key", () => {
    assert.deepEqual(Object.keys(samples).sort(), [...ROUTE_KEYS].sort());
  });

  it("builds absolute paths ending in a slash", () => {
    for (const lang of LANGS) {
      for (const [key, params] of Object.entries(samples)) {
        assert.match(route(lang, key, params), /^\/(?:[a-z0-9-]+\/)*$/, `${lang} ${key}`);
      }
    }
  });

  it("keeps Albanian pages under /sq/ with Albanian slugs", () => {
    assert.equal(route("en", "book", { id: "bukhari" }), "/books/bukhari/");
    assert.equal(route("sq", "book", { id: "bukhari" }), "/sq/libra/bukhari/");
    assert.equal(route("sq", "surah", { n: 2 }), "/sq/lexo/kurani/2/");
    assert.deepEqual(alternates("category", { cat: "quran" }), [
      { lang: "en", path: "/quran/" },
      { lang: "sq", path: "/sq/kurani/" },
    ]);
  });

  it("never gives two pages the same path", () => {
    const paths = new Set();
    const add = (lang, key, params) => {
      const path = route(lang, key, params);
      assert.ok(!paths.has(path), `duplicate path ${path}`);
      paths.add(path);
    };
    for (const lang of LANGS) {
      for (const key of ["home", "books", "quranIndex", "hadithIndex", "apis", "openData", "translate", "about", "search"]) add(lang, key);
      for (const cat of ["quran", "hadith", "fiqh"]) add(lang, "category", { cat });
      for (const b of data.catalog.books) add(lang, "book", { id: b.id });
      for (const s of data.surahs) add(lang, "surah", { n: s.n });
      for (const c of data.collections) {
        add(lang, "collection", { col: c.key });
        for (const s of c.sections) add(lang, "section", { col: c.key, sec: s.n });
      }
    }
  });
});
