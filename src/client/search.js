import { scoreEntry } from "../lib/filter.mjs";
import { fold } from "../lib/text.mjs";
import { el, fetchJson, syncLanguageLinks, t } from "./lib/dom.js";

const TYPES = ["book", "surah", "collection", "section", "page"];
const PER_GROUP = 20;

export async function initSearch() {
  const results = document.getElementById("search-results");
  const form = document.querySelector("[data-search-form]");
  const input = form.querySelector("input[name=q]");
  input.value = new URLSearchParams(location.search).get("q") || "";

  let index;
  try {
    index = await fetchJson(results.dataset.index);
  } catch (error) {
    console.error(error);
    results.replaceChildren(el("p", { class: "reader-error", role: "alert" }, t("search.error")));
    return;
  }

  function render() {
    const q = input.value.trim();
    const words = fold(q).split(/\s+/).filter(Boolean);
    if (!words.length) {
      results.replaceChildren(el("p", { class: "muted" }, t("search.prompt")));
      return;
    }
    const hits = index.items
      .map((item) => ({ item, score: scoreEntry(item, words) }))
      .filter((h) => h.score > 0)
      .sort((a, b) => b.score - a.score);
    if (!hits.length) {
      results.replaceChildren(el("p", {}, t("search.none", { q })));
      return;
    }
    const groups = TYPES.map((type) => ({ type, hits: hits.filter((h) => h.item.type === type) })).filter((g) => g.hits.length);
    results.replaceChildren(
      el("p", { class: "result-line" }, t("search.results", { n: hits.length, q })),
      ...groups.map((g) =>
        el(
          "section",
          { class: "search-group" },
          el("h2", { class: "section-title" }, `${t(`search.types.${g.type}`)} (${g.hits.length})`),
          el(
            "ul",
            { class: "search-list" },
            g.hits.slice(0, PER_GROUP).map(({ item }) =>
              el(
                "li",
                {},
                el("a", { href: item.url }, item.title),
                item.ar ? el("span", { class: "search-ar", lang: "ar", dir: "rtl" }, item.ar) : null,
                item.sub ? el("span", { class: "search-sub muted" }, item.sub) : null,
              ),
            ),
          ),
          g.hits.length > PER_GROUP ? el("p", { class: "muted small" }, t("search.more", { n: PER_GROUP })) : null,
        ),
      ),
    );
  }

  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = input.value.trim();
      history.replaceState(null, "", q ? `${location.pathname}?q=${encodeURIComponent(q)}` : location.pathname);
      syncLanguageLinks();
      render();
    }, 120);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    render();
  });
  render();
}
