import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { html, jsonScript, raw, toString } from "../src/lib/html.mjs";
import { translator } from "../src/lib/i18n.mjs";
import { cleanText, fold, format } from "../src/lib/text.mjs";
import { matchesBook, scoreEntry } from "../src/lib/filter.mjs";

describe("html", () => {
  it("escapes interpolated values", () => {
    assert.equal(toString(html`<p>${'<a href="x">&'}</p>`), "<p>&lt;a href=&quot;x&quot;&gt;&amp;</p>");
  });
  it("keeps raw and nested html untouched", () => {
    const inner = html`<b>${"<i>"}</b>`;
    assert.equal(toString(html`<p>${inner}${raw("<br>")}</p>`), "<p><b>&lt;i&gt;</b><br></p>");
  });
  it("renders arrays and drops null, undefined and false", () => {
    assert.equal(toString(html`${["a", null, undefined, false, "b"]}`), "ab");
  });
  it("keeps zero", () => {
    assert.equal(toString(html`${0}`), "0");
  });
  it("makes JSON safe inside a script element", () => {
    assert.equal(toString(jsonScript({ s: "</script>" })), '{"s":"\\u003c/script>"}');
  });
});

describe("text", () => {
  it("folds case, accents and apostrophes", () => {
    assert.equal(fold("Shafi'i Përgjigje ʿAbd"), "shafii pergjigje abd");
  });
  it("fills placeholders and leaves unknown ones", () => {
    assert.equal(format("{a} of {b} {c}", { a: 1, b: 2 }), "1 of 2 {c}");
  });
  it("repairs mojibake in hadith text", () => {
    assert.equal(cleanText("Allah's Messenger (ï·º)  said"), "Allah's Messenger (ﷺ) said");
  });
});

describe("filters", () => {
  const row = { cat: "fiqh", sub: "classical", school: "shafii", sq: "needed", license: "pd", pdf: "1", search: fold("Minhaj al-Talibin Nawawi") };
  const base = { tab: "all", q: "", school: "", sq: "", pd: false, pdf: false };

  it("matches with no filters", () => assert.ok(matchesBook(row, base)));
  it("filters by tab key", () => {
    assert.ok(matchesBook(row, { ...base, tab: "classical" }, "sub"));
    assert.ok(!matchesBook(row, { ...base, tab: "manual" }, "sub"));
    assert.ok(matchesBook(row, { ...base, tab: "manual" }, "sub", { ignoreTab: true }));
  });
  it("needs every search word", () => {
    assert.ok(matchesBook(row, { ...base, q: "nawawi minhaj" }));
    assert.ok(!matchesBook(row, { ...base, q: "nawawi hidaya" }));
  });
  it("applies school, Albanian, licence and PDF filters", () => {
    assert.ok(!matchesBook(row, { ...base, school: "hanafi" }));
    assert.ok(!matchesBook(row, { ...base, sq: "available" }));
    assert.ok(matchesBook(row, { ...base, pd: true, pdf: true }));
    assert.ok(!matchesBook({ ...row, pdf: "0" }, { ...base, pdf: true }));
  });
  it("ranks title matches above keyword matches", () => {
    const entry = { t: fold("Sahih al-Bukhari"), k: fold("hadith collection") };
    assert.ok(scoreEntry(entry, ["bukhari"]) > scoreEntry(entry, ["hadith"]));
    assert.equal(scoreEntry(entry, ["bukhari", "missing"]), 0);
  });
});

describe("translator", () => {
  const t = translator({ lang: "en", a: { b: "Hello {name}" } });
  it("looks up dotted paths and fills placeholders", () => assert.equal(t("a.b", { name: "Ali" }), "Hello Ali"));
  it("throws on a missing string", () => assert.throws(() => t("a.c"), /Missing string "a\.c"/));
});
