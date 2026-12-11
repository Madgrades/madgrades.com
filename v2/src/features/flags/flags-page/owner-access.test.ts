import { describe, expect, it } from "vitest";
import { signAccessToken } from "../../../site/flags/flag-signing.ts";
import { UsedTokens } from "./owner-access.ts";

const key = "k".repeat(32);
const now = 1_800_000_000;

describe("UsedTokens", () => {
  it("lets a genuine token in once", () => {
    const used = new UsedTokens();
    const token = signAccessToken(key, now + 60);
    expect(used.redeem(key, token, now)).toBe(true);
    expect(used.redeem(key, token, now + 1)).toBe(false);
    expect(used.redeem(key, signAccessToken(key, now + 61), now + 1)).toBe(
      true,
    );
  });

  it("refuses a forged or expired token without remembering it", () => {
    const used = new UsedTokens();
    expect(
      used.redeem(key, signAccessToken("o".repeat(32), now + 60), now),
    ).toBe(false);
    const token = signAccessToken(key, now + 60);
    expect(used.redeem(key, token, now + 60)).toBe(false);
  });
});
