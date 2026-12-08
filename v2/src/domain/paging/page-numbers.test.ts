import { describe, expect, it } from "vitest";
import { pageItems } from "./page-numbers.ts";

const render = (current: number, total: number) =>
  pageItems(current, total)
    .map((item) => (item.kind === "page" ? String(item.page) : "…"))
    .join(" ");

describe("pageItems", () => {
  it("matches today's explore pagination", () => {
    expect(render(1, 47)).toBe("1 2 3 4 5 … 47");
    expect(render(10, 47)).toBe("1 … 9 10 11 … 47");
    expect(render(47, 47)).toBe("1 … 43 44 45 46 47");
  });

  it("shows a single page alone", () => {
    expect(render(1, 1)).toBe("1");
    expect(render(2, 3)).toBe("1 2 3");
  });
});
