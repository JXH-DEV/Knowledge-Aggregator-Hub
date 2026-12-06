import { format } from "./text.mjs";

// throws on a missing key, so a typo breaks the build instead of printing nothing
export function translator(strings) {
  return function t(path, vars) {
    const value = path.split(".").reduce((node, key) => (node == null ? undefined : node[key]), strings);
    if (value === undefined) throw new Error(`Missing string "${path}" in ${strings.lang}.json`);
    return vars && typeof value === "string" ? format(value, vars) : value;
  };
}

export function formatDate(iso, locale) {
  const date = new Date(`${iso}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}
