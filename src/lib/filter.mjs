import { fold } from "./text.mjs";

export const EMPTY_FILTER = Object.freeze({ tab: "all", q: "", school: "", sq: "", pd: false, pdf: false });

// data = a book row's dataset. tabKey is "cat" on /books/ and "sub" on the category pages.
export function matchesBook(data, state, tabKey = "cat", { ignoreTab = false } = {}) {
  if (!ignoreTab && state.tab && state.tab !== "all" && data[tabKey] !== state.tab) return false;
  if (state.school && data.school !== state.school) return false;
  if (state.sq && data.sq !== state.sq) return false;
  if (state.pd && data.license !== "pd") return false;
  if (state.pdf && data.pdf !== "1") return false;
  if (state.q) {
    const words = fold(state.q).split(/\s+/).filter(Boolean);
    if (!words.every((word) => (data.search || "").includes(word))) return false;
  }
  return true;
}

// every word has to match; hits in the title count for more
export function scoreEntry(entry, words) {
  if (!words.length) return 0;
  let score = 0;
  for (const word of words) {
    if (entry.t.includes(word)) score += entry.t.startsWith(word) ? 6 : 4;
    else if (entry.k.includes(word)) score += 1;
    else return 0;
  }
  return score;
}
