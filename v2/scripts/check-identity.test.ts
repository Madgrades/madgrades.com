import { afterEach, describe, expect, it, vi } from "vitest";
import { checkCookies, checkHeaders } from "./check-identity.ts";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("checkHeaders", () => {
  it("sends the staging cookie with the check key", () => {
    vi.stubEnv("MADGRADES_CHECK_KEY", "k3y");
    expect(checkHeaders()).toEqual({
      cookie: "mg_staging=1; madgrades_check=k3y",
    });
  });
});

describe("checkCookies", () => {
  it("gives a deployed site the staging and check cookies", () => {
    vi.stubEnv("MADGRADES_CHECK_KEY", "k3y");
    const cookies = checkCookies("https://beta.madgrades.com/about");
    expect(cookies.map(({ name, value }) => [name, value])).toEqual([
      ["mg_staging", "1"],
      ["madgrades_check", "k3y"],
    ]);
    for (const cookie of cookies) {
      expect(cookie).toMatchObject({
        domain: "beta.madgrades.com",
        secure: true,
        httpOnly: true,
      });
    }
  });

  it("gives a local server none", () => {
    vi.stubEnv("MADGRADES_CHECK_KEY", "k3y");
    expect(checkCookies("http://localhost:4321")).toEqual([]);
    expect(checkCookies("http://127.0.0.1:8080")).toEqual([]);
  });
});
