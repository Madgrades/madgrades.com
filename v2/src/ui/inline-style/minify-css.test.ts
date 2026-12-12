import { describe, expect, it } from "vitest";
import { minifyCss } from "./minify-css.ts";

describe("minifyCss", () => {
  it("drops comments and spaces that don't change meaning", () => {
    expect(
      minifyCss(`
        /* Why the rule exists. */
        .card > .title,
        .card .meta {
          color: var(--color-text);
          margin: 0 auto;
        }
      `),
    ).toBe(".card>.title,.card .meta{color:var(--color-text);margin:0 auto}");
  });

  it("keeps the space before a pseudo-class, which selects descendants", () => {
    expect(minifyCss(".row :is(a, b) { opacity: 1; }")).toBe(
      ".row :is(a,b){opacity:1}",
    );
  });

  it("drops a comment inside a selector list", () => {
    expect(minifyCss(".a, /* the b case */ .b { gap: 0; }")).toBe(
      ".a,.b{gap:0}",
    );
  });
});
