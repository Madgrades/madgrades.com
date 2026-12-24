import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/theme/warm.css", "utf8");
const screenOnly = "@media screen and (forced-colors: none) {";
const screenBlock = css.slice(
  css.indexOf(screenOnly),
  css.indexOf("\n}\n", css.indexOf(screenOnly)),
);

function token(rule: string, name: string): string {
  const value = new RegExp(`${name}: (#[0-9a-f]{6});`).exec(rule)?.[1];
  if (value === undefined) {
    throw new Error(`${name} has no hex value`);
  }
  return value;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort(
    (x, y) => x - y,
  );
  return (high + 0.05) / (low + 0.05);
}

describe("the warm look", () => {
  // Its selectors outrank the print palette and the forced-colors tokens, so
  // a color outside this block prints near-white text from dark mode.
  it("sets colors on screens only, never in print or forced colors", () => {
    expect(css).toContain(screenOnly);
    expect(css.match(/--color-[\w-]+:/g)).toEqual(
      screenBlock.match(/--color-[\w-]+:/g),
    );
  });

  it("draws gray chart marks at 3:1 or more on the page and its tint", () => {
    const [light = "", dark = ""] = screenBlock.split(
      ':root[data-look="warm"][data-theme="dark"]',
    );
    const mark = token(light, "--color-chart-bar");
    for (const under of ["--color-bg", "--color-tint"]) {
      expect(contrast(mark, token(light, under)), under).toBeGreaterThanOrEqual(
        3,
      );
    }
    expect(
      contrast(token(dark, "--color-chart-bar"), token(dark, "--color-bg")),
    ).toBeGreaterThanOrEqual(3);
  });
});
