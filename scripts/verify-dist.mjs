// Sanity checks on dist/ after a build: titles, one h1 per page, internal links, nothing the CSP would block.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const errors = [];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function targetExists(urlPath) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0]);
  if (!clean || clean === "/") return existsSync(join(dist, "index.html"));
  const path = join(dist, clean);
  if (clean.endsWith("/")) return existsSync(join(path, "index.html"));
  return existsSync(path) || existsSync(join(path, "index.html"));
}

if (!existsSync(join(dist, "_headers"))) {
  console.error("dist/_headers is missing. Run `npm run build` first.");
  process.exit(1);
}

const pages = walk(dist).filter((f) => f.endsWith(".html"));
for (const file of pages) {
  const page = file.slice(dist.length).split("\\").join("/");
  const source = readFileSync(file, "utf8");
  const problem = (message) => errors.push(`${page}: ${message}`);

  if (!/<html lang="[a-z]{2}">/.test(source)) problem("missing <html lang>");
  if (!/<title>[^<]+<\/title>/.test(source)) problem("missing <title>");
  const h1 = (source.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) problem(`expected one <h1>, found ${h1}`);
  if (/\sstyle="/.test(source)) problem("inline style attribute (blocked by the CSP)");
  if (/undefined|\[object Object\]/.test(source.replace(/<script type="application\/(?:ld\+)?json"[\s\S]*?<\/script>/g, ""))) {
    problem('contains "undefined" or "[object Object]"');
  }
  for (const [, attrs] of source.matchAll(/<script\b([^>]*)>/g)) {
    if (!/\bsrc=/.test(attrs) && !/type="application\/(?:ld\+)?json"/.test(attrs)) problem("inline executable <script> (blocked by the CSP)");
  }

  const ids = [...source.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const duplicate = ids.find((id, i) => ids.indexOf(id) !== i);
  if (duplicate) problem(`duplicate id "${duplicate}"`);

  const refs = [...source.matchAll(/\s(?:href|src|data-index|data-viewer-css)="(\/[^"/][^"]*|\/)"/g)].map((m) => m[1]);
  for (const ref of new Set(refs)) {
    if (!targetExists(ref.replace(/&amp;/g, "&"))) problem(`broken internal link ${ref}`);
  }
  for (const [, base] of source.matchAll(/data-pdfjs-base="([^"]+)"/g)) {
    if (!existsSync(join(dist, base, "pdf.worker.min.mjs"))) problem(`PDF.js worker missing under ${base}`);
  }

  if (/<link rel="canonical"/.test(source) && !/hreflang="x-default"/.test(source) && !page.endsWith("404.html")) {
    problem("canonical link without hreflang alternates");
  }
}

const headers = readFileSync(join(dist, "_headers"), "utf8");
if (!/Content-Security-Policy: /.test(headers)) errors.push("_headers: no Content-Security-Policy");

if (existsSync(join(dist, "sitemap.xml"))) {
  for (const [, loc] of readFileSync(join(dist, "sitemap.xml"), "utf8").matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)) {
    if (!targetExists(loc)) errors.push(`sitemap.xml: ${loc} does not exist`);
  }
}

if (errors.length) {
  console.error(`dist/ has ${errors.length} problem(s):\n  ${errors.slice(0, 50).join("\n  ")}${errors.length > 50 ? `\n  … and ${errors.length - 50} more` : ""}`);
  process.exit(1);
}
console.log(`dist/ looks good: ${pages.length} pages checked.`);
