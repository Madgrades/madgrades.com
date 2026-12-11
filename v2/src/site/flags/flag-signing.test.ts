import { describe, expect, it } from "vitest";
import {
  signAccessToken,
  signOwnerCookie,
  tokenSeconds,
  verifyAccessToken,
  verifyOwnerCookie,
} from "./flag-signing.ts";

const key = "k".repeat(32);
const otherKey = "o".repeat(32);
const now = 1_800_000_000;

describe("the owner cookie", () => {
  const session = { names: ["demo-flag", "gpa-trends"], expires: now + 60 };

  it("round-trips the flags it names until it expires", () => {
    const value = signOwnerCookie(key, session);
    expect(verifyOwnerCookie(key, value, now)).toEqual(session);
    expect(verifyOwnerCookie(key, value, now + 60)).toBeUndefined();
  });

  it("holds no flag at all", () => {
    const value = signOwnerCookie(key, { names: [], expires: now + 60 });
    expect(verifyOwnerCookie(key, value, now)).toEqual({
      names: [],
      expires: now + 60,
    });
  });

  it("is refused when signed with another key", () => {
    const value = signOwnerCookie(otherKey, session);
    expect(verifyOwnerCookie(key, value, now)).toBeUndefined();
  });

  it("is refused when its flags or expiry are edited", () => {
    const value = signOwnerCookie(key, session);
    const signature = value.slice(value.lastIndexOf(".") + 1);
    for (const forged of [
      `v1.${String(now + 60)}.demo-flag_gpa-trends_secret.${signature}`,
      `v1.${String(now + 6000)}.demo-flag_gpa-trends.${signature}`,
      value.replace("demo-flag_", ""),
    ]) {
      expect(verifyOwnerCookie(key, forged, now)).toBeUndefined();
    }
  });

  it("is refused when garbled or unsigned", () => {
    for (const garbled of [
      "",
      "demo-flag",
      "v1.123.demo-flag",
      `v1.${String(now + 60)}.demo-flag.`,
      `v2.${String(now + 60)}.demo-flag.abc`,
    ]) {
      expect(verifyOwnerCookie(key, garbled, now)).toBeUndefined();
    }
  });

  it("never passes as a link token, or a token as a cookie", () => {
    const token = signAccessToken(key, now + 60);
    expect(verifyOwnerCookie(key, `v1.${token}`, now)).toBeUndefined();
    const cookie = signOwnerCookie(key, { names: [], expires: now + 60 });
    const [, expires, , signature] = cookie.split(".");
    expect(
      verifyAccessToken(key, `${expires ?? ""}.${signature ?? ""}`, now),
    ).toBe(false);
  });
});

describe("the /flags link token", () => {
  it("works until it expires", () => {
    const token = signAccessToken(key, now + 60);
    expect(verifyAccessToken(key, token, now)).toBe(true);
    expect(verifyAccessToken(key, token, now + 60)).toBe(false);
  });

  it("is refused when it claims to last longer than a link may", () => {
    const token = signAccessToken(key, now + tokenSeconds + 1);
    expect(verifyAccessToken(key, token, now)).toBe(false);
    expect(
      verifyAccessToken(key, signAccessToken(key, now + tokenSeconds), now),
    ).toBe(true);
  });

  it("is refused when signed with another key or edited", () => {
    expect(
      verifyAccessToken(key, signAccessToken(otherKey, now + 60), now),
    ).toBe(false);
    const token = signAccessToken(key, now + 60);
    const signature = token.slice(token.indexOf(".") + 1);
    expect(
      verifyAccessToken(key, `${String(now + 120)}.${signature}`, now),
    ).toBe(false);
    expect(verifyAccessToken(key, "", now)).toBe(false);
    expect(verifyAccessToken(key, "1", now)).toBe(false);
  });
});
