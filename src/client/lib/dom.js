import { githubMirror } from "../../lib/mirror.mjs";
import { format } from "../../lib/text.mjs";

let pageData;

export function getPageData() {
  if (!pageData) {
    const node = document.getElementById("page-data");
    pageData = node ? JSON.parse(node.textContent) : { lang: "en", strings: {} };
  }
  return pageData;
}

export function t(path, vars) {
  const value = path.split(".").reduce((node, key) => (node == null ? undefined : node[key]), getPageData().strings);
  if (typeof value !== "string") return path;
  return vars ? format(value, vars) : value;
}

// el("a", { href: "#x" }, "text") - string children are added as text, never parsed as HTML
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (name === "class") node.className = value;
    else if (name === "text") node.textContent = value;
    else if (name.startsWith("on") && typeof value === "function") node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? "" : String(value));
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // throws in some private modes; prefs are optional anyway
    }
  },
};

export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function flash(button, label) {
  const original = button.dataset.label || button.textContent;
  button.dataset.label = original;
  button.textContent = label;
  clearTimeout(button._flashTimer);
  button._flashTimer = setTimeout(() => {
    button.textContent = original;
  }, 1400);
}

export async function fetchJson(url, { timeout = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// see lib/mirror.mjs
export async function fetchJsonMirrored(url, options) {
  try {
    return await fetchJson(url, options);
  } catch (error) {
    const mirror = githubMirror(url);
    if (!mirror) throw error;
    return fetchJson(mirror, options);
  }
}

// keep the EN/SQ switch on the same view (query string + hash)
export function syncLanguageLinks() {
  for (const link of document.querySelectorAll("[data-lang-link]")) {
    const url = new URL(link.getAttribute("href"), location.href);
    url.search = location.search;
    url.hash = location.hash;
    link.setAttribute("href", url.pathname + url.search + url.hash);
  }
}

export function scrollToHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  document.querySelectorAll(".is-target").forEach((node) => node.classList.remove("is-target"));
  target.classList.add("is-target");
  target.scrollIntoView({ block: "start" });
}

export const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
