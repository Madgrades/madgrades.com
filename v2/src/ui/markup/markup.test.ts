import { attr, escapeHtml, Markup, markup } from "./markup.ts";

describe("markup", () => {
  it("escapes values and keeps the template's own markup", () => {
    expect(String(markup`<a href="${'/x?a=1&b="2"'}">${"<b>"}</a>`)).toBe(
      '<a href="/x?a=1&amp;b=&quot;2&quot;">&lt;b&gt;</a>',
    );
  });

  it("passes markup through, joins arrays and skips empty values", () => {
    const items = ["a", "b"].map((x) => markup`<li>${x}</li>`);
    const list = markup`<ul>${items}${undefined}${false}${null}${0}</ul>`;
    expect(String(list)).toBe("<ul><li>a</li><li>b</li>0</ul>");
  });
});

describe("attr", () => {
  it("writes an escaped attribute, a bare one, or nothing", () => {
    expect(String(attr("title", `"Tom's"`))).toBe(
      ' title="&quot;Tom&#39;s&quot;"',
    );
    expect(String(attr("hidden", true))).toBe(" hidden");
    expect(String(attr("title", undefined))).toBe("");
    expect(String(attr("title", false))).toBe("");
    expect(attr("x", 1)).toBeInstanceOf(Markup);
  });
});

describe("escapeHtml", () => {
  it("escapes all five characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});
