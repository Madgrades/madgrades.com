import { Code, ConnectError } from "@connectrpc/connect";
import { describe, expect, it } from "vitest";
import { rateLimitRetryAfter } from "./rate-limit.ts";

function exhausted(retryAfter?: string): ConnectError {
  const metadata = new Headers();
  if (retryAfter !== undefined) {
    metadata.set("retry-after", retryAfter);
  }
  return new ConnectError(
    "This address is over the site key's rate limit.",
    Code.ResourceExhausted,
    metadata,
  );
}

describe("rateLimitRetryAfter", () => {
  it("reads the API's retry-after", () => {
    expect(rateLimitRetryAfter(exhausted("3"))).toBe(3);
    expect(rateLimitRetryAfter(exhausted("60"))).toBe(60);
  });

  it("waits a few seconds when the API names no valid wait", () => {
    for (const value of [undefined, "", "soon", "0", "-1", "1.5"]) {
      expect(rateLimitRetryAfter(exhausted(value))).toBe(5);
    }
  });

  it("is undefined for every other error", () => {
    for (const error of [
      new ConnectError("down", Code.Unavailable),
      new ConnectError("missing", Code.NotFound),
      new ConnectError("slow", Code.DeadlineExceeded),
      new Error("boom"),
      undefined,
      "resource_exhausted",
    ]) {
      expect(rateLimitRetryAfter(error)).toBeUndefined();
    }
  });
});
