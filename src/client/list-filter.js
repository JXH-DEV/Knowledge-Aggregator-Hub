import { fold } from "../lib/text.mjs";
import { el, t } from "./lib/dom.js";

export function initListFilters() {
  for (const box of document.querySelectorAll("[data-list-filter]")) {
    const input = box.querySelector("[data-list-filter-input]");
    const list = box.parentElement.querySelector("[data-list]");
    if (!input || !list) continue;
    const items = [...list.querySelectorAll("[data-list-item]")].map((node) => ({ node, text: fold(node.dataset.search) }));
    const none = el("p", { class: "muted", hidden: true }, t("listNone"));
    list.after(none);
    box.hidden = false;
    input.addEventListener("input", () => {
      const words = fold(input.value).split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const item of items) {
        const visible = words.every((w) => item.text.includes(w));
        item.node.hidden = !visible;
        if (visible) shown += 1;
      }
      none.hidden = shown !== 0;
    });
  }
}
