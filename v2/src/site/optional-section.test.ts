import { Code, ConnectError } from "@connectrpc/connect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { noStoreCacheControl } from "./cache-control.ts";
import { optionalSection } from "./optional-section.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("optionalSection", () => {
  it("passes an answer through and leaves the response as it was", async () => {
    const response = { headers: new Headers() };
    await expect(
      optionalSection(response, "Chart", Promise.resolve(3)),
    ).resolves.toBe(3);
    expect(response.headers.has("cache-control")).toBe(false);
  });

  it("leaves the section off when the API fails, and logs it once", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    for (const code of [
      Code.Unavailable,
      Code.ResourceExhausted,
      Code.DeadlineExceeded,
    ]) {
      const response = { headers: new Headers() };
      const error = new ConnectError("failed", code);
      await expect(
        optionalSection(response, "Chart", Promise.reject(error)),
      ).resolves.toBeUndefined();
      expect(log).toHaveBeenLastCalledWith("Chart left off the page", error);
      expect(response.headers.get("cache-control")).toBe(noStoreCacheControl);
    }
    expect(log).toHaveBeenCalledTimes(3);
  });

  it("still throws an error that isn't the API's", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bug = new TypeError("cannot read properties of undefined");
    await expect(
      optionalSection({ headers: new Headers() }, "Chart", Promise.reject(bug)),
    ).rejects.toBe(bug);
    expect(log).not.toHaveBeenCalled();
  });
});
