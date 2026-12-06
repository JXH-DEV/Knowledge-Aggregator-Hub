// "Shafi'i" -> "shafii", "përgjigje" -> "pergjigje"
export const fold = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’‘ʿʾ`]/g, "");

export const format = (template, vars = {}) =>
  String(template).replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));

// some hadith text in the API is UTF-8 that got decoded as cp1252 at some point
const MOJIBAKE = [
  ["ï·º", "ﷺ"],
  ["â€™", "’"],
  ["â€˜", "‘"],
  ["â€œ", "“"],
  ["â€\u009d", "”"],
  ["â€”", "—"],
  ["â€“", "–"],
  ["â€¦", "…"],
  ["Â ", " "],
];

export function cleanText(value) {
  let text = String(value ?? "");
  for (const [bad, good] of MOJIBAKE) {
    if (text.includes(bad)) text = text.split(bad).join(good);
  }
  return text.replace(/\s+/g, " ").trim();
}

export const formatNumber = (value, locale) => new Intl.NumberFormat(locale).format(value);
