import { describe, expect, it } from "vitest";
import { OnceClaims } from "./worker-claims.ts";

describe("OnceClaims", () => {
  it("grants an id once until it expires", () => {
    const claims = new OnceClaims();
    expect(claims.claim("a", 100, 10)).toBe(true);
    expect(claims.claim("a", 100, 20)).toBe(false);
    expect(claims.claim("b", 100, 20)).toBe(true);
  });

  it("forgets an id once it has expired", () => {
    const claims = new OnceClaims();
    expect(claims.claim("a", 100, 10)).toBe(true);
    expect(claims.claim("a", 200, 100)).toBe(true);
  });
});
