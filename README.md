# Kutubhane

**A hub for free Qur'an, hadith and fiqh books in English and Albanian.**

Live site: https://drita-e-dijes.netlify.app/

Kutubhane (كتبخانه, "library") doesn't publish or host any books. It gathers links to free Islamic books and Qur'an and hadith sources that already sit on publisher sites such as IslamHouse and IIUM, and puts them in one catalogue you can search and filter. Each book points to its original publisher, and the site tracks which ones still have no Albanian translation.

## What's in the catalogue

86 books, sorted into three categories:

- **Qur'an and tafsir** (22): translations, tafsir and study aids
- **Hadith** (19): the major collections, selections such as Riyad as-Salihin and the Forty Hadith, and works on the hadith sciences
- **Fiqh** (45): classical texts from the four schools, legal theory, handbooks and worship manuals

28 of the books already have an Albanian edition, and 10 are in the public domain. Every book links straight to the publisher's own PDF, scan or web page. Where the host allows it, the PDF opens inside the site, so you can read it without leaving or downloading it.

## Two readers

The **Qur'an reader** covers all 114 surahs. The Arabic sits next to English and Albanian translations, so you can read them side by side.

The **hadith reader** has seven collections and 394 chapters: Bukhari, Muslim, the four Sunan and the Muwatta.

Neither reader stores any text. They pull it live from QuranEnc, AlQuran Cloud and Fawaz Ahmed's Hadith API, in the same way the catalogue pulls PDFs from the publishers. That keeps copyrighted translations out of this repo and means reading doesn't cost the site any bandwidth.

## Albanian

Albanian is a full version of the site at `/sq/`, not an add-on. Every book is marked as available in Albanian, in progress, or still needed, and a separate "Into Albanian" page lists the books waiting for a translator. Among the Albanian editions listed are Qur'an translations by Sherif Ahmeti, Hasan I. Nahi and Feti Mehdiu, the Forty Hadith of al-Nawawi, Riyad as-Salihin, Ibn Baz's guide to the Prophet's prayer, Hisn al-Muslim and a text on legal maxims.

## For developers

The hub also indexes 13 public Qur'an and hadith APIs and datasets, with a page where you can try them out. The site's own catalogue is open too, as JSON under `/api/v1/`, with an open-data page that explains it.

## About the books

Everything linked here stays with its publisher (IslamHouse, IIUM, Rowad, QuranEnc, Quran.com and others), and each source keeps its own terms. Only the pre-1930 translations are public domain and free to reuse. Please ask a publisher before republishing or translating one of their books. Every link was last checked on 16 November 2026, and an automatic link check runs every Monday.

---


## Where things are

```
data/catalog.json          books and APIs, in English and Albanian
data/glossary.json         English / Albanian / Arabic terms
data/quran/, data/hadith/  surah and chapter lists for the readers
src/i18n/                  interface text (en.json, sq.json)
src/routes.mjs             every URL, in both languages
src/templates/             page templates
src/client/                browser code; main.js loads what each page needs
scripts/                   build, preview and checks
headers.json               CSP and other response headers
```

## Adding or editing a book

Each book is an entry in `data/catalog.json`:

```json
{
  "id": "bulugh",
  "cat": "hadith",
  "sub": "ahkam",
  "madhhab": null,
  "title": { "en": "Bulugh al-Maram", "sq": "Bulugul Meram" },
  "ar": "بلوغ المرام من أدلة الأحكام",
  "author": "Ibn Hajar al-'Asqalani (d. 852/1449)",
  "desc": { "en": "…", "sq": "…" },
  "langs": ["en"],
  "license": "free",
  "sq": "needed",
  "links": [
    { "t": "pdf", "lang": "en", "host": "IslamHouse", "url": "https://…", "size": "25.3 MB" }
  ]
}
```

`cat` is `quran`, `hadith` or `fiqh`, and `sub` must be one of the keys under `sub` in `src/i18n/en.json`. `license` is `pd` (public domain), `free` (free to read, publisher keeps the rights) or `open`. `sq` tracks the Albanian edition: `available`, `in_progress`, `needed`, or `na`. Link types are `pdf`, `web` and `api`. PDFs on d1.islamhouse.com open in the built-in viewer, archive.org links open in the scan viewer, and an optional `reader` field points a book at one of the readers.

When an Albanian translation comes out, add its link with `"lang": "sq"` and set `sq` to `available`. If an entry has a mistake (a missing translation, an unknown value, a plain http link), the build stops and says what. Missing interface strings in `en.json` or `sq.json` also stop the build.

After a clean `npm run check-links`, update `verified` at the top of `catalog.json`. That date is shown in the footer.


## Headers, CI and the API

The build writes `dist/_headers` from `headers.json` and adds every host the pages fetch from to `connect-src`, so a new API in the catalogue is allowed without editing the policy. Assets are cached for a year as immutable. `/api/*` is cached for an hour and sends `Access-Control-Allow-Origin: *`. Netlify adds HSTS itself.

`.github/workflows/ci.yml` runs `npm test` on every push and pull request. `.github/workflows/links.yml` runs the link check every Monday morning, and GitHub emails you if it fails.

The JSON API lives under `/api/v1/`: `catalog.json`, `books.json`, `books/{id}.json`, `categories/{quran,hadith,fiqh}.json`, `albanian.json`, `to-translate.json` and `apis.json`. `index.json` lists them.

## Licences

PDF.js is Apache 2.0. The fonts (Alegreya, Alegreya Sans, Amiri, IBM Plex Mono) are under the SIL Open Font License, and the licence files are copied into `dist/assets/fonts/`.
