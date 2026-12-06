const CATS = ["quran", "hadith", "fiqh"];
const LICENSES = ["pd", "free", "open"];
const SQ_STATUS = ["available", "in_progress", "needed", "na"];
const LINK_TYPES = ["pdf", "web", "api"];
const SCHOOLS = ["hanafi", "maliki", "shafii", "hanbali"];

function keyPaths(value, prefix = "") {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
}

export function validate({ catalog, i18n, surahs, collections, translations }) {
  const errors = [];
  const langs = Object.keys(i18n);
  const subs = i18n.en.sub ?? {};
  const collectionKeys = new Set(collections.map((c) => c.key));
  const translationIds = new Set(translations.map((t) => t.id));

  // sq.json must have exactly the keys en.json has
  const enKeys = new Set(keyPaths(i18n.en));
  for (const lang of langs.filter((l) => l !== "en")) {
    const keys = new Set(keyPaths(i18n[lang]));
    for (const k of enKeys) if (!keys.has(k)) errors.push(`i18n/${lang}.json: missing "${k}"`);
    for (const k of keys) if (!enKeys.has(k)) errors.push(`i18n/${lang}.json: unknown key "${k}"`);
  }

  const ids = new Set();
  for (const b of catalog.books) {
    const where = `book "${b.id}"`;
    if (!/^[a-z0-9-]+$/.test(b.id ?? "")) errors.push(`${where}: id must use lowercase letters, digits and hyphens`);
    if (ids.has(b.id)) errors.push(`${where}: duplicate id`);
    ids.add(b.id);
    for (const lang of langs) {
      if (!b.title?.[lang]) errors.push(`${where}: missing title.${lang}`);
      if (!b.desc?.[lang]) errors.push(`${where}: missing desc.${lang}`);
    }
    if (!CATS.includes(b.cat)) errors.push(`${where}: unknown cat "${b.cat}"`);
    if (!subs[b.sub]) errors.push(`${where}: unknown sub "${b.sub}"`);
    if (b.madhhab && !SCHOOLS.includes(b.madhhab)) errors.push(`${where}: unknown madhhab "${b.madhhab}"`);
    if (!LICENSES.includes(b.license)) errors.push(`${where}: unknown license "${b.license}"`);
    if (!SQ_STATUS.includes(b.sq)) errors.push(`${where}: unknown sq status "${b.sq}"`);
    if (!b.links?.length) errors.push(`${where}: no links`);
    for (const l of b.links ?? []) {
      if (!LINK_TYPES.includes(l.t)) errors.push(`${where}: unknown link type "${l.t}"`);
      if (!/^https:\/\//.test(l.url ?? "")) errors.push(`${where}: link must be https: ${l.url}`);
      if (!langs.includes(l.lang)) errors.push(`${where}: link language "${l.lang}" has no interface strings`);
    }
    if (b.reader) {
      if (b.reader.type === "hadith" && !collectionKeys.has(b.reader.collection)) {
        errors.push(`${where}: unknown hadith collection "${b.reader.collection}"`);
      } else if (b.reader.type === "quran" && !translationIds.has(b.reader.translation)) {
        errors.push(`${where}: unknown Qur'an translation "${b.reader.translation}"`);
      } else if (!["hadith", "quran"].includes(b.reader.type)) {
        errors.push(`${where}: unknown reader type "${b.reader.type}"`);
      }
    }
  }

  const apiIds = new Set();
  for (const a of catalog.apis) {
    const where = `api "${a.id}"`;
    if (apiIds.has(a.id)) errors.push(`${where}: duplicate id`);
    apiIds.add(a.id);
    if (!["none", "key"].includes(a.auth)) errors.push(`${where}: auth must be "none" or "key"`);
    for (const lang of langs) {
      if (!a.desc?.[lang]) errors.push(`${where}: missing desc.${lang}`);
      for (const e of a.endpoints ?? []) if (!e.label?.[lang]) errors.push(`${where}: endpoint missing label.${lang}`);
    }
  }

  if (surahs.length !== 114) errors.push(`data/quran/surahs.json: expected 114 surahs, found ${surahs.length}`);
  for (const s of surahs) {
    if (!s.ar || !s.en || !s.sq || !(s.ayahs > 0)) errors.push(`surah ${s.n}: incomplete entry`);
  }
  for (const c of collections) {
    if (!ids.has(c.bookId)) errors.push(`collection "${c.key}": bookId "${c.bookId}" is not in the catalogue`);
    if (!c.sections?.length) errors.push(`collection "${c.key}": no sections`);
  }
  for (const t of translations) {
    if (!langs.includes(t.lang)) errors.push(`translation "${t.id}": unknown language "${t.lang}"`);
    if (!["quranenc", "alquran"].includes(t.source)) errors.push(`translation "${t.id}": unknown source "${t.source}"`);
  }

  return errors;
}
