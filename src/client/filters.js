import { EMPTY_FILTER, matchesBook } from "../lib/filter.mjs";
import { syncLanguageLinks, t } from "./lib/dom.js";

export function initFilters() {
  const form = document.getElementById("filters");
  const tabKey = form.dataset.tabKey;
  const tabParam = tabKey === "cat" ? "cat" : "type";
  const books = [...document.querySelectorAll("[data-book]")];
  const groups = [...document.querySelectorAll("[data-group]")];
  const tabs = [...form.querySelectorAll("[data-tab]")];
  const resultLine = document.getElementById("result-line");
  const empty = document.getElementById("empty");
  const fields = {
    q: form.querySelector("#q"),
    school: form.querySelector("#school"),
    sq: form.querySelector("#sq"),
    pd: form.querySelector("#pd"),
    pdf: form.querySelector("#pdf"),
  };
  const state = { ...EMPTY_FILTER };

  const optionExists = (select, value) => !select || [...select.options].some((o) => o.value === value);

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const tab = params.get(tabParam);
    if (tabs.some((b) => b.dataset.tab === tab)) state.tab = tab;
    state.q = params.get("q") || "";
    const school = params.get("school") || "";
    if (fields.school && optionExists(fields.school, school)) state.school = school;
    const sq = params.get("sq") || "";
    if (optionExists(fields.sq, sq)) state.sq = sq;
    state.pd = params.get("pd") === "1";
    state.pdf = params.get("pdf") === "1";

    fields.q.value = state.q;
    if (fields.school) fields.school.value = state.school;
    fields.sq.value = state.sq;
    fields.pd.checked = state.pd;
    fields.pdf.checked = state.pdf;
  }

  function writeUrl() {
    const params = new URLSearchParams();
    if (state.tab !== "all") params.set(tabParam, state.tab);
    if (state.q) params.set("q", state.q);
    if (state.school) params.set("school", state.school);
    if (state.sq) params.set("sq", state.sq);
    if (state.pd) params.set("pd", "1");
    if (state.pdf) params.set("pdf", "1");
    const query = params.toString();
    history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}${location.hash}`);
    syncLanguageLinks();
  }

  function apply({ updateUrl = true } = {}) {
    let shown = 0;
    for (const row of books) {
      const visible = matchesBook(row.dataset, state, tabKey);
      row.hidden = !visible;
      if (visible) shown += 1;
    }
    for (const group of groups) {
      const visible = group.querySelectorAll("[data-book]:not([hidden])").length;
      group.hidden = visible === 0;
      const count = group.querySelector(".group-n");
      if (count) count.textContent = visible;
    }
    for (const tab of tabs) {
      const value = tab.dataset.tab;
      tab.setAttribute("aria-pressed", String(value === state.tab));
      const n = books.filter((row) => (value === "all" || row.dataset[tabKey] === value) && matchesBook(row.dataset, state, tabKey, { ignoreTab: true })).length;
      tab.querySelector(".tab-n").textContent = n;
    }
    resultLine.textContent = t("showing", { shown, total: books.length });
    empty.hidden = shown !== 0;
    if (updateUrl) writeUrl();
  }

  form.hidden = false;
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-tab]");
    if (!tab) return;
    state.tab = tab.dataset.tab;
    apply();
  });
  fields.q.addEventListener("input", () => {
    state.q = fields.q.value.trim();
    apply();
  });
  fields.school?.addEventListener("change", () => {
    state.school = fields.school.value;
    apply();
  });
  fields.sq.addEventListener("change", () => {
    state.sq = fields.sq.value;
    apply();
  });
  fields.pd.addEventListener("change", () => {
    state.pd = fields.pd.checked;
    apply();
  });
  fields.pdf.addEventListener("change", () => {
    state.pdf = fields.pdf.checked;
    apply();
  });
  document.getElementById("reset")?.addEventListener("click", () => {
    Object.assign(state, EMPTY_FILTER);
    form.reset();
    apply();
  });

  readUrl();
  if (location.search) apply({ updateUrl: false });
}
