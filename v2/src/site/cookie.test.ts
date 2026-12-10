import { describe, expect, it } from "vitest";
import { formatPreferenceCookie, isHttpsOrigin } from "./cookie.ts";

describe("isHttpsOrigin", () => {
  it("detects HTTPS origins and rejects HTTP or invalid strings", () => {
    expect(isHttpsOrigin("https://madgrades.com")).toBe(true);
    expect(isHttpsOrigin("https://staging.madgrades.com")).toBe(true);
    expect(isHttpsOrigin("http://localhost:4321")).toBe(false);
    expect(isHttpsOrigin("not-a-url")).toBe(false);
  });
});

describe("formatPreferenceCookie", () => {
  it("sets Path, Max-Age, SameSite, and optional HttpOnly and Secure flags", () => {
    expect(
      formatPreferenceCookie({
        name: "lang",
        value: "zh-CN",
        maxAge: 31536000,
        httpOnly: true,
        secure: true,
      }),
    ).toBe(
      "lang=zh-CN; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly; Secure",
    );
    expect(
      formatPreferenceCookie({
        name: "mg_range",
        value: "5y",
        maxAge: 31536000,
        httpOnly: false,
        secure: false,
      }),
    ).toBe("mg_range=5y; Path=/; Max-Age=31536000; SameSite=Lax");
  });
});
