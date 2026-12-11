import { describe, expect, it } from "vitest";
import { checkKeyFromCookies } from "./check-key.ts";

describe("checkKeyFromCookies", () => {
  it("reads the check cookie among others", () => {
    expect(
      checkKeyFromCookies("_ga=GA1.1.1; madgrades_check=abc123; theme=dark"),
    ).toBe("abc123");
    expect(checkKeyFromCookies("madgrades_check=abc123")).toBe("abc123");
  });

  it("ignores a missing, empty or unsendable value", () => {
    expect(checkKeyFromCookies(null)).toBeUndefined();
    expect(checkKeyFromCookies("theme=dark")).toBeUndefined();
    expect(checkKeyFromCookies("madgrades_check=")).toBeUndefined();
    expect(checkKeyFromCookies("madgrades_check=a\tb")).toBeUndefined();
    expect(
      checkKeyFromCookies(`madgrades_check=${"a".repeat(257)}`),
    ).toBeUndefined();
  });
});
