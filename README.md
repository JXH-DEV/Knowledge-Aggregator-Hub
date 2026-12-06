# Kutubhane

A small website of free Qur'an, hadith and fiqh books, in English and Albanian. There are 86 books so far. Where the host allows it, the PDFs and scans open right on the page. There's also a Qur'an reader and a hadith reader (Bukhari, Muslim, the four Sunan and the Muwatta). English is at `/` and Albanian at `/sq/`.

The site is static. `npm run build` writes about 1,200 pages into `dist/`, and a little JavaScript handles filtering, search, the PDF viewer and the readers. You can read everything with JavaScript turned off.

None of the book text is stored in this repo. The Qur'an reader pulls from QuranEnc and falls back to AlQuran Cloud. The hadith reader pulls from Fawaz Ahmed's Hadith API on jsDelivr and falls back to raw.githubusercontent.com, since jsDelivr won't serve some files from large repos. PDFs come straight from IslamHouse. That keeps copyrighted translations out of the repo and keeps reading from using up Netlify bandwidth.



## What's where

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

Each book is an entry in `data/catalog.json`. This is a typical one:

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

`cat` is `quran`, `hadith` or `fiqh`. `sub` has to match one of the keys under `sub` in `src/i18n/en.json`. `license` is `pd` for public domain, `free` for free to read with the publisher keeping the rights, or `open`. `sq` tracks the Albanian edition and is one of `available`, `in_progress`, `needed`, or `na` if it doesn't apply. Link types are `pdf`, `web` and `api`. PDFs on d1.islamhouse.com open in the built-in viewer, and archive.org links open in the scan viewer. An optional `reader` field points a book at the Qur'an or hadith reader.

When an Albanian translation comes out, add its link with `"lang": "sq"` and change `sq` to `available`.

If something's wrong, such as a missing translation, an unknown value or a plain http link, the build stops and says what. It does the same for any interface string missing from `en.json` or `sq.json`.

Once `npm run check-links` passes cleanly, update `verified` at the top of `catalog.json`. That date is shown in the footer.

## Licences

The books belong to their publishers (IslamHouse, IIUM, Rowad, QuranEnc, Quran.com and others), apart from the pre-1930 translations, which are public domain. Ask a publisher before republishing or translating one of their books.

PDF.js is Apache 2.0. The fonts (Alegreya, Alegreya Sans, Amiri, IBM Plex Mono) are under the SIL Open Font License, and the licence files are copied into `dist/assets/fonts/`.****
