import { describe, expect, it } from "vitest";
import { fetchArchived } from "./archive-fetch.ts";

/**
 * A fetch that gives these answers in turn, or fails where one is an error,
 * each after `took` milliseconds.
 */
function answering(answers: readonly (number | Error)[], took = 10) {
  const left = [...answers];
  const waited: number[] = [];
  const seen: (RequestInit | undefined)[] = [];
  const init = { headers: { range: "bytes=0-9" } };
  let clock = 0;
  const run = () =>
    fetchArchived(
      "https://archive.test/a.pdf",
      init,
      (_url, sent) => {
        seen.push(sent);
        clock += took;
        const next = left.shift();
        return typeof next === "number"
          ? Promise.resolve(new Response(null, { status: next }))
          : Promise.reject(next ?? new Error("no more answers"));
      },
      (milliseconds) => {
        waited.push(milliseconds);
        return Promise.resolve();
      },
      () => clock,
    );
  return { run, left, waited, seen, init };
}

describe("fetchArchived", () => {
  it("asks once when the file or a plain no comes back", async () => {
    for (const status of [200, 206, 404, 416]) {
      const { run, waited } = answering([status]);
      expect((await run()).status).toBe(status);
      expect(waited).toEqual([]);
    }
  });

  it("tries again after a network error, a 429 and a 5xx", async () => {
    for (const first of [new Error("reset"), 429, 502]) {
      const { run, waited, seen, init } = answering([first, 503, 200]);
      expect((await run()).status).toBe(200);
      expect(seen).toEqual([init, init, init]);
      expect(waited).toEqual([300, 1000]);
    }
  });

  it("gives up after three tries with the last answer or error", async () => {
    const failing = answering([502, 502, 503, 200]);
    expect((await failing.run()).status).toBe(503);
    expect(failing.left).toEqual([200]);
    const unreachable = answering([502, 502, new Error("reset")]);
    await expect(unreachable.run()).rejects.toThrow("reset");
  });

  it("doesn't try again after a slow failure", async () => {
    const slow = answering([502, 200], 6000);
    expect((await slow.run()).status).toBe(502);
    const silent = answering([new Error("timeout"), 200], 6000);
    await expect(silent.run()).rejects.toThrow("timeout");
    expect([...slow.waited, ...silent.waited]).toEqual([]);
  });
});
