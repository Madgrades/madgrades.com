import { describe, expect, it } from "vitest";
import { allowsChange } from "./same-origin-post.ts";

const site = "https://madgrades.com";

describe("allowsChange", () => {
  it("lets reads through from anywhere", () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      expect(allowsChange(method, null, site)).toBe(true);
      expect(allowsChange(method, "https://evil.example", site)).toBe(true);
    }
  });

  it("lets a form posted from this site through", () => {
    expect(allowsChange("POST", "https://madgrades.com", site)).toBe(true);
    expect(
      allowsChange("POST", "http://127.0.0.1:4321", "http://127.0.0.1:4321/"),
    ).toBe(true);
  });

  it("refuses a post from another site, scheme or port, or with no Origin", () => {
    for (const origin of [
      "https://evil.example",
      "http://madgrades.com",
      "https://madgrades.com:8443",
      "https://beta.madgrades.com",
      "null",
    ]) {
      expect(allowsChange("POST", origin, site), origin).toBe(false);
    }
    expect(allowsChange("POST", null, site)).toBe(false);
    expect(allowsChange("DELETE", null, site)).toBe(false);
  });
});
