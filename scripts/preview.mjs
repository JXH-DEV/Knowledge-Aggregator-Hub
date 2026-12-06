import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const port = Number(process.env.PORT) || 4173;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".bcmap": "application/octet-stream",
  ".pfb": "application/octet-stream",
  ".ttf": "font/ttf",
  ".icc": "application/vnd.iccprofile",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

if (!existsSync(join(dist, "_headers"))) {
  console.error("dist/ is missing or incomplete. Run `npm run build` first.");
  process.exit(1);
}

// mimic Netlify: apply dist/_headers (minus upgrade-insecure-requests, since this is plain http)
function parseHeaders(text) {
  const rules = [];
  let current = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    if (!line.startsWith(" ")) {
      current = { prefix: line.trim().replace(/\*$/, ""), headers: [] };
      rules.push(current);
    } else if (current) {
      const i = line.indexOf(":");
      current.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/;\s*upgrade-insecure-requests/, "")]);
    }
  }
  return rules;
}

function resolveFile(urlPath) {
  const target = normalize(join(dist, decodeURIComponent(urlPath)));
  if (!target.startsWith(dist)) return null;
  if (existsSync(target) && statSync(target).isDirectory()) {
    const index = join(target, "index.html");
    return existsSync(index) ? index : null;
  }
  return existsSync(target) ? target : null;
}

createServer((req, res) => {
  const path = (req.url || "/").split("?")[0];
  let file = null;
  try {
    file = resolveFile(path);
  } catch {
    file = null;
  }
  // Netlify adds the trailing slash too
  if (file && file.endsWith("index.html") && !path.endsWith("/") && !path.endsWith(".html")) {
    res.writeHead(301, { Location: `${path}/` });
    res.end();
    return;
  }
  const status = file ? 200 : 404;
  file ??= join(dist, "404.html");

  const headers = { "Content-Type": TYPES[extname(file)] || "application/octet-stream" };
  // re-read every time so a rebuild shows up without restarting
  for (const rule of parseHeaders(readFileSync(join(dist, "_headers"), "utf8"))) {
    if (path.startsWith(rule.prefix)) for (const [name, value] of rule.headers) headers[name] = value;
  }
  res.writeHead(status, headers);
  createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => {
  console.log(`Serving dist/ at http://localhost:${port}`);
});
