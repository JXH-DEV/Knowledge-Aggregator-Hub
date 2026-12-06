# Kutubhane

A small library site for Qur'an, hadith and fiqh books that are free to read, in English and Albanian. It lists 86 books, shows the PDFs and scans on the page where the host allows it, and has a Qur'an reader and a hadith reader (Bukhari, Muslim, the four Sunan and the Muwatta). English lives at `/`, Albanian at `/sq/`.

It's a static site. `npm run build` renders about 1,200 pages into `dist/`, and a bit of JavaScript adds filtering, search, the PDF viewer and the readers. Everything is readable without JavaScript.

The readers don't store any text. The Qur'an reader loads from QuranEnc (falling back to AlQuran Cloud), the hadith reader loads from Fawaz Ahmed's Hadith API on jsDelivr (falling back to raw.githubusercontent.com, because jsDelivr refuses some files from large repos), and PDFs come straight from IslamHouse. So no copyrighted translations end up in this repo, and reading doesn't eat into Netlify bandwidth.

## Running it

You need Node 22.

```bash
npm ci
npm run build
npm run preview    # http://localhost:4173, with the same headers as production
```

Other scripts:

- `npm test` runs the unit tests, builds, then checks every page in `dist/` (one h1, a title, no broken internal links, nothing the CSP would block).
- `npm run check-links` requests every book link, API endpoint and reader source and exits with 1 if something is broken. Sunnah.com blocks bots, so it's reported separately rather than as a failure.
- `npm run fetch-data` regenerates the surah list and the hadith chapter list. The build never touches the network, so you only need this when the sources change.

## Where things are

```
data/catalog.json          the books and APIs (English + Albanian text)
data/glossary.json         English / Albanian / Arabic terms
data/quran/, data/hadith/  surah and chapter lists for the readers
src/i18n/                  interface text, en.json and sq.json
src/routes.mjs             every URL, in both languages
src/templates/             page templates
src/client/                browser code; main.js loads whatever a page needs
scripts/                   build, preview, checks
headers.json               CSP and other response headers
```

## Adding or editing a book

Books are entries in `data/catalog.json`. A typical one:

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

`cat` is `quran`, `hadith` or `fiqh`, and `sub` has to be one of the keys under `sub` in `src/i18n/en.json`. `license` is `pd` (public domain), `free` (free to read, publisher keeps the rights) or `open`. `sq` tracks the Albanian edition: `available`, `in_progress`, `needed`, or `na` when it doesn't apply. Link types are `pdf`, `web` and `api`; PDFs on `d1.islamhouse.com` get the built-in viewer and `archive.org` links get the scan viewer. An optional `reader` field points a book at the Qur'an or hadith reader.

When an Albanian translation comes out, add its link with `"lang": "sq"` and set `sq` to `available`. If you get something wrong (a missing translation, an unknown value, a plain http link), the build stops and tells you what. The same goes for interface strings: anything missing from `en.json` or `sq.json` fails the build.

After a clean `npm run check-links`, update `verified` at the top of `catalog.json`; that date shows in the footer.

## Deploying on Netlify

`netlify.toml` already has the build command and publish directory, and Netlify picks up Node 22 from `.node-version` and installs dependencies from `package-lock.json`.

1. Push this folder to GitHub.
2. In Netlify: **Add new project → Import an existing project**, pick the repo. If the site isn't at the repo root, set **Base directory**.
3. Deploy.

Canonical links, hreflang and the sitemap use Netlify's site URL (your custom domain once you add one). Set `SITE_URL` if you want something else.

No Git? Build locally and drag `dist/` onto the project's Deploys page:

```bash
SITE_URL=https://your-site.netlify.app npm run build
```

On Windows PowerShell that's `$env:SITE_URL = "https://your-site.netlify.app"; npm run build`.

The free plan works on monthly credits. Production deploys and bandwidth both use them, and the site gets paused if they run out, so batch your catalogue edits rather than pushing every small change.

### Headers

The build writes `dist/_headers` from `headers.json`, adding every host the pages actually fetch from to `connect-src`, so a new API in the catalogue is allowed without touching the policy. Assets get a one-year immutable cache (their names contain a hash), `/api/*` gets a one-hour cache and `Access-Control-Allow-Origin: *`. Netlify adds HSTS on its own.

## CI

`.github/workflows/ci.yml` runs `npm test` on every push and pull request. `.github/workflows/links.yml` runs the link check every Monday morning; if it fails, GitHub emails you.

## The JSON API

The site publishes its own catalogue under `/api/v1/`: `catalog.json`, `books.json`, `books/{id}.json`, `categories/{quran,hadith,fiqh}.json`, `albanian.json`, `to-translate.json` and `apis.json`. `index.json` lists them.

## Licences

The books themselves stay with their publishers (IslamHouse, IIUM, Rowad, QuranEnc, Quran.com and others), except the pre-1930 translations, which are public domain. Ask a publisher before republishing or translating their book.

PDF.js is Apache 2.0. The fonts (Alegreya, Alegreya Sans, Amiri, IBM Plex Mono) are under the SIL Open Font License; the licence files are copied into `dist/assets/fonts/`.
