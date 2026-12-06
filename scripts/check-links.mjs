import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { githubMirror } from "../src/lib/mirror.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(root, "data/catalog.json"), "utf8"));

const CONCURRENCY = 6;
const TIMEOUT_MS = 30000;
const RETRY_DELAY_MS = 3000;
// some sites (sunnah.com) answer bots with 403/429 but work fine in a browser
const BOT_BLOCKED = /^(401|403|429)$/;

const urls = new Map();
const add = (url, source) => {
  if (!url || /\{[A-Za-z_]+\}/.test(url)) return;
  if (!urls.has(url)) urls.set(url, source);
};
for (const b of catalog.books) for (const l of b.links) add(l.url, `book ${b.id}`);
for (const a of catalog.apis) {
  add(a.docs, `api ${a.id} docs`);
  if (a.auth === "none") for (const e of a.endpoints) add(e.url, `api ${a.id}`);
}

// also check what the readers fetch at runtime
const translations = JSON.parse(readFileSync(join(root, "data/quran/translations.json"), "utf8"));
const collections = JSON.parse(readFileSync(join(root, "data/hadith/collections.json"), "utf8"));
const alquranEditions = new Set(["quran-uthmani"]);
for (const tr of translations) {
  if (tr.source === "quranenc") add(`https://quranenc.com/api/v1/translation/sura/${tr.id}/1`, `Qur'an reader ${tr.id}`);
  alquranEditions.add(tr.source === "alquran" ? tr.id : tr.fallback);
}
for (const edition of alquranEditions) add(`https://api.alquran.cloud/v1/surah/1/${edition}`, `Qur'an reader ${edition}`);
for (const c of collections) {
  const first = c.sections[0].n;
  for (const edition of Object.values(c.editions)) {
    add(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${edition}/sections/${first}.min.json`, `hadith reader ${c.key}`);
  }
}

async function check(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { Range: "bytes=0-0", "User-Agent": "kutubhane-link-check/1.0" },
    });
    await res.body?.cancel();
    return { status: res.status };
  } catch (error) {
    return { status: 0, error: error.name === "AbortError" ? "timeout" : error.message };
  } finally {
    clearTimeout(timer);
  }
}

const isOk = (status) => status >= 200 && status < 400;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const queue = [...urls.entries()];
const results = [];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const [url, source] = queue.shift();
      let result = await check(url);
      const mirror = githubMirror(url);
      if (!isOk(result.status) && mirror) {
        const viaMirror = await check(mirror);
        if (isOk(viaMirror.status)) result = { ...viaMirror, note: "via raw.githubusercontent.com" };
      }
      // archive.org and friends are flaky, so give everything a second try
      if (!isOk(result.status) && !BOT_BLOCKED.test(String(result.status))) {
        await sleep(RETRY_DELAY_MS);
        result = await check(url);
      }
      results.push({ url, source, ...result });
    }
  }),
);

const ok = results.filter((r) => isOk(r.status));
const blocked = results.filter((r) => BOT_BLOCKED.test(String(r.status)));
const broken = results.filter((r) => !ok.includes(r) && !blocked.includes(r));

const mirrored = results.filter((r) => r.note);

console.log(`Checked ${results.length} URLs: ${ok.length} ok, ${blocked.length} refused automated access, ${broken.length} broken.`);
for (const r of mirrored) console.log(`  mirror  ${r.url}  (${r.source}) ${r.note}`);
for (const r of blocked) console.log(`  refused ${r.status}  ${r.url}  (${r.source})`);
for (const r of broken) console.log(`  BROKEN  ${r.status || r.error}  ${r.url}  (${r.source})`);

process.exitCode = broken.length ? 1 : 0;
