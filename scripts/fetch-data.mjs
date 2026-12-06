// Regenerates data/quran/surahs.json and data/hadith/collections.json.
// Run it by hand (npm run fetch-data) when the sources change. The build itself works offline.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const COLLECTIONS = [
  { key: "bukhari", en: "Sahih al-Bukhari", bookId: "bukhari", ar: "صحيح البخاري", sq: "Sahihu i Buhariut" },
  { key: "muslim", en: "Sahih Muslim", bookId: "muslim", ar: "صحيح مسلم", sq: "Sahihu i Muslimit" },
  { key: "abudawud", en: "Sunan Abi Dawud", bookId: "abudawud", ar: "سنن أبي داود", sq: "Sunenet e Ebu Davudit" },
  { key: "tirmidhi", en: "Jami' at-Tirmidhi", bookId: "tirmidhi", ar: "جامع الترمذي", sq: "Xhamiu i Tirmidhiut" },
  { key: "nasai", en: "Sunan an-Nasa'i", bookId: "nasai", ar: "سنن النسائي", sq: "Sunenet e Nesaiut" },
  { key: "ibnmajah", en: "Sunan Ibn Majah", bookId: "ibnmajah", ar: "سنن ابن ماجه", sq: "Sunenet e Ibn Maxhes" },
  { key: "malik", en: "Al-Muwatta of Imam Malik", bookId: "muwatta", ar: "موطأ مالك", sq: "El-Muvatta i imam Malikut" },
];

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "kutubhane-data/1.0" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url, { headers: { "User-Agent": "kutubhane-data/1.0" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

function save(path, value) {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`);
  console.log(`wrote ${path}`);
}

async function surahs() {
  const { chapters } = await getJson("https://api.quran.com/api/v4/chapters?language=en");
  const page = await getText("https://quranenc.com/sq/browse/albanian_nahi");
  const albanian = new Map(
    [...page.matchAll(/surah_number">\s*(\d+)\s*<\/span>[\s\S]*?<h2 class="fs20 fw-bolder">([^<]+)<\/h2>/g)].map(([, n, name]) => [
      Number(n),
      name.trim(),
    ]),
  );
  if (chapters.length !== 114) throw new Error(`expected 114 surahs, got ${chapters.length}`);
  if (albanian.size !== 114) throw new Error(`expected 114 Albanian names, got ${albanian.size}`);

  return chapters.map((c) => ({
    n: c.id,
    ar: c.name_arabic,
    en: c.name_simple,
    meaning: c.translated_name.name,
    sq: albanian.get(c.id),
    ayahs: c.verses_count,
    place: c.revelation_place === "madinah" ? "madinah" : "makkah",
    order: c.revelation_order,
  }));
}

async function collections() {
  const info = await getJson("https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/info.json");
  return COLLECTIONS.map((c) => {
    const meta = info[c.key]?.metadata;
    if (!meta) throw new Error(`no metadata for ${c.key}`);
    const sections = Object.entries(meta.sections)
      .map(([n, title]) => {
        const detail = meta.section_details?.[n] ?? {};
        return {
          n: Number(n),
          title: String(title).trim(),
          first: detail.hadithnumber_first,
          last: detail.hadithnumber_last,
        };
      })
      .filter((s) => s.n > 0 && s.title && s.first > 0 && s.last >= s.first)
      .sort((a, b) => a.n - b.n);
    return {
      key: c.key,
      bookId: c.bookId,
      name: { en: c.en, sq: c.sq, ar: c.ar },
      editions: { en: `eng-${c.key}`, ar: `ara-${c.key}` },
      total: meta.last_hadithnumber,
      sections,
    };
  });
}

save("data/quran/surahs.json", await surahs());
save("data/hadith/collections.json", await collections());
