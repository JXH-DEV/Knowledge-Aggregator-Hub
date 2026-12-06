import { githubMirror } from "../lib/mirror.mjs";
import { el, t } from "./lib/dom.js";

const PREVIEW_LIMIT = 9000;
const TIMEOUT_MS = 20000;

function outputPanel(row) {
  let out = row.querySelector(".out");
  if (!out) {
    out = el("div", { class: "out" }, el("div", { class: "out-meta", role: "status" }), el("pre", { tabindex: "0" }));
    row.append(out);
  }
  return { out, meta: out.querySelector(".out-meta"), pre: out.querySelector("pre") };
}

function setMeta(meta, parts) {
  meta.replaceChildren(...parts.map(([text, cls]) => el("span", { class: cls }, text)));
}

async function run(button) {
  const { out, meta, pre } = outputPanel(button.closest(".ep"));
  out.hidden = false;
  pre.textContent = "";
  setMeta(meta, [[t("calling")]]);
  button.disabled = true;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = performance.now();
  try {
    let res = await fetch(button.dataset.run, { signal: controller.signal });
    let via = null;
    const mirror = githubMirror(button.dataset.run);
    if (!res.ok && mirror) {
      res = await fetch(mirror, { signal: controller.signal });
      via = new URL(mirror).host;
    }
    const text = await res.text();
    const ms = Math.round(performance.now() - started);
    let body = text;
    try {
      body = JSON.stringify(JSON.parse(text), null, 2);
    } catch {}
    const kb = (new Blob([text]).size / 1024).toFixed(1);
    setMeta(meta, [[String(res.status), res.ok ? "out-ok" : "out-err"], [`${kb} KB`], [`${ms} ms`], via ? [`via ${via}`] : null].filter(Boolean));
    pre.textContent = body.length > PREVIEW_LIMIT ? `${body.slice(0, PREVIEW_LIMIT)}\n…\n${t("truncated")}` : body;
  } catch {
    setMeta(meta, [[t("blocked"), "out-err"]]);
  } finally {
    clearTimeout(timer);
    button.disabled = false;
  }
}

function initApiTabs() {
  const bar = document.getElementById("api-tabs");
  if (!bar) return;
  const cards = [...document.querySelectorAll(".api")];
  bar.hidden = false;
  bar.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-api-cat]");
    if (!tab) return;
    const cat = tab.dataset.apiCat;
    for (const other of bar.querySelectorAll("[data-api-cat]")) other.setAttribute("aria-pressed", String(other === tab));
    for (const card of cards) card.hidden = cat !== "all" && card.dataset.apiCat !== cat;
  });
}

export function initEndpoints() {
  for (const button of document.querySelectorAll("[data-run]")) button.hidden = false;
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-run]");
    if (button) run(button);
  });
  initApiTabs();
}
