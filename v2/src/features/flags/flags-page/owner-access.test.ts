import { describe, expect, it } from "vitest";
import { signAccessToken } from "../../../site/flags/flag-signing.ts";
import { OnceClaims } from "../../../site/worker-claims.ts";
import { UsedTokens } from "./owner-access.ts";

const key = "k".repeat(32);
const now = 1_800_000_000;

/** Used tokens held in this test, as a single process holds them. */
function usedTokens(): UsedTokens {
  const claims = new OnceClaims();
  return new UsedTokens((id, expires) =>
    Promise.resolve(claims.claim(id, expires, now)),
  );
}

describe("UsedTokens", () => {
  it("lets a genuine token in once", async () => {
    const used = usedTokens();
    const token = signAccessToken(key, now + 60);
    expect(await used.redeem(key, token, now)).toBe(true);
    expect(await used.redeem(key, token, now + 1)).toBe(false);
    expect(
      await used.redeem(key, signAccessToken(key, now + 61), now + 1),
    ).toBe(true);
  });

  it("refuses a forged or expired token without remembering it", async () => {
    const used = usedTokens();
    expect(
      await used.redeem(key, signAccessToken("o".repeat(32), now + 60), now),
    ).toBe(false);
    const token = signAccessToken(key, now + 60);
    expect(await used.redeem(key, token, now + 60)).toBe(false);
  });
});
