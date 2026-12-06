# Kutubhane

A small website of free Qur'an, hadith and fiqh books, in English and Albanian. There are 86 books so far. Where the host allows it, the PDFs and scans open right on the page. There's also a Qur'an reader and a hadith reader (Bukhari, Muslim, the four Sunan and the Muwatta). English is at `/` and Albanian at `/sq/`.

The site is static. `npm run build` writes about 1,200 pages into `dist/`, and a little JavaScript handles filtering, search, the PDF viewer and the readers. You can read everything with JavaScript turned off.

None of the book text is stored in this repo. The Qur'an reader pulls from QuranEnc and falls back to AlQuran Cloud. The hadith reader pulls from Fawaz Ahmed's Hadith API on jsDelivr and falls back to raw.githubusercontent.com, since jsDelivr won't serve some files from large repos. PDFs come straight from IslamHouse. That keeps copyrighted translations out of the repo and keeps reading from using up Netlify bandwidth.

## Running it locally

You need Node 22.

```
npm ci
npm run build
npm run preview
```

The preview runs at http://localhost:4173 with the same headers as production.

Other scripts:

- `npm test` runs the unit tests, builds the site, then checks every page in `dist/` for one h1, a title, working internal links and nothing the CSP would block.
- `npm run check-links` requests every book link, API endpoint and reader source, and exits with 1 if any are broken. Sunnah.com blocks bots, so it gets reported separately instead of counting as a failure.
- `npm run fetch-data` rebuilds the surah list and the hadith chapter list. The build never uses the network, so you only need this when those sources change.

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

## Deploying to Netlify

`netlify.toml` already has the build command and publish directory. Netlify reads Node 22 from `.node-version` and installs from `package-lock.json`.

1. Push the folder to GitHub.
2. In Netlify, choose Add new project, then Import an existing project, and pick the repo. If the site isn't at the repo root, set the base directory.
3. Deploy.

Canonical links, hreflang and the sitemap use your Netlify site URL, or your custom domain once you add one. Set `SITE_URL` if you want something different.

If you're not using Git, build locally and drag `dist/` onto the project's Deploys page:

```
SITE_URL=https://your-site.netlify.app npm run build
```

In Windows PowerShell:

```
$env:SITE_URL = "https://your-site.netlify.app"; npm run build
```

The free plan runs on monthly credits, and both production deploys and bandwidth use them. If they run out, the site gets paused. It's worth batching catalogue edits instead of pushing every small change.

## Headers

The build writes `dist/_headers` from `headers.json`. It adds every host the pages fetch from to `connect-src`, so a new API in the catalogue is allowed without editing the policy. Assets are cached for a year as immutable, since their names contain a hash. `/api/*` is cached for an hour and sends `Access-Control-Allow-Origin: *`. Netlify adds HSTS itself.

## CI

`.github/workflows/ci.yml` runs `npm test` on every push and pull request. `.github/workflows/links.yml` runs the link check every Monday morning, and GitHub emails you if it fails.

## The JSON API

The site publishes its own catalogue under `/api/v1/`: `catalog.json`, `books.json`, `books/{id}.json`, `categories/{quran,hadith,fiqh}.json`, `albanian.json`, `to-translate.json` and `apis.json`. `index.json` lists them.

## Licences

The books belong to their publishers (IslamHouse, IIUM, Rowad, QuranEnc, Quran.com and others), apart from the pre-1930 translations, which are public domain. Ask a publisher before republishing or translating one of their books.

PDF.js is Apache 2.0. The fonts (Alegreya, Alegreya Sans, Amiri, IBM Plex Mono) are under the SIL Open Font License, and the licence files are copied into `dist/assets/fonts/`.****
