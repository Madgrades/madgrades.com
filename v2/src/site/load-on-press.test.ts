import { describe, expect, it } from "vitest";
import { type LinkPress, pressedPage } from "./load-on-press.ts";

const here = new URL("https://madgrades.com/explore/courses?page=2");
const press = (change: Partial<LinkPress>): LinkPress => ({
  href: "https://madgrades.com/courses/abc",
  target: "",
  download: false,
  button: 0,
  modified: false,
  ...change,
});

describe("pressedPage", () => {
  it("loads an internal page pressed with the primary button", () => {
    expect(pressedPage(press({}), here)?.href).toBe(
      "https://madgrades.com/courses/abc",
    );
  });

  it("drops the fragment, which the server never sees", () => {
    expect(
      pressedPage(press({ href: "https://madgrades.com/about#faq" }), here)
        ?.href,
    ).toBe("https://madgrades.com/about");
  });

  it("loads another page of the same path", () => {
    expect(
      pressedPage(
        press({ href: "https://madgrades.com/explore/courses?page=3" }),
        here,
      )?.href,
    ).toBe("https://madgrades.com/explore/courses?page=3");
  });

  it.each<[string, Partial<LinkPress>]>([
    ["another site", { href: "https://github.com/Madgrades" }],
    ["another scheme", { href: "mailto:hello@madgrades.com" }],
    ["the language switch", { href: "https://madgrades.com/lang/zh-CN?to=/" }],
    ["the bare language switch", { href: "https://madgrades.com/lang" }],
    [
      "this same page",
      { href: "https://madgrades.com/explore/courses?page=2" },
    ],
    [
      "a fragment of this page",
      { href: "https://madgrades.com/explore/courses?page=2#table" },
    ],
    ["a download", { download: true }],
    ["a new tab by target", { target: "_blank" }],
    ["a middle click", { button: 1 }],
    ["a right click", { button: 2 }],
    ["a press with a modifier key", { modified: true }],
  ])("skips %s", (_, change) => {
    expect(pressedPage(press(change), here)).toBeUndefined();
  });

  it("loads a link that targets this tab by name", () => {
    expect(pressedPage(press({ target: "_self" }), here)).toBeDefined();
  });
});
