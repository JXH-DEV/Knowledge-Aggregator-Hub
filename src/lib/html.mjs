const RAW = Symbol("raw");

// Small tagged-template helper. Interpolated values are escaped unless they come from html`` or raw().

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

export const raw = (value) => ({ [RAW]: String(value) });

const isRaw = (value) => typeof value === "object" && value !== null && RAW in value;

function toHtml(value) {
  if (value == null || value === false) return "";
  if (Array.isArray(value)) return value.map(toHtml).join("");
  if (isRaw(value)) return value[RAW];
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => {
    out += toHtml(value) + strings[i + 1];
  });
  return raw(out);
}

export const toString = (value) => toHtml(value);

// for <script type="application/json"> and JSON-LD blocks
export const jsonScript = (value) => raw(JSON.stringify(value).replace(/</g, "\\u003c"));
