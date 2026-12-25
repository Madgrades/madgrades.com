import { describe, expect, it } from "vitest";
import { searchWords } from "./search-words.ts";

describe("searchWords", () => {
  it("drops the degree and school from a major's slug", () => {
    expect(searchWords("biology-bs-l-s")).toBe("biology");
    expect(searchWords("computer-sciences-bs")).toBe("computer sciences");
    expect(searchWords("art-history-ba")).toBe("art history");
    expect(searchWords("journalism-jba")).toBe("journalism");
  });

  it("drops the kind of program the page isn't for", () => {
    expect(searchWords("computer-sciences-certificate")).toBe(
      "computer sciences",
    );
    expect(searchWords("french-minor")).toBe("french");
  });

  it("keeps a first word that looks like a degree", () => {
    expect(searchWords("ba-studies")).toBe("ba studies");
  });

  it("keeps every word when there is no degree", () => {
    expect(searchWords("dance")).toBe("dance");
  });
});
