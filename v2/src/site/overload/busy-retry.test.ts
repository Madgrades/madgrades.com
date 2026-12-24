import {
  formatRetryRecord,
  parseRetryRecord,
  planRetry,
  type RetryRecord,
} from "./busy-retry.ts";

/** The waits of each try in turn, until it stops. */
function waits(random: number): number[] {
  const found: number[] = [];
  let record: RetryRecord | undefined;
  let now = 1_000_000;
  for (;;) {
    const plan = planRetry(record, now, random);
    if (plan.kind === "stop") {
      return found;
    }
    found.push(plan.ms);
    record = plan.record;
    now += plan.ms;
  }
}

describe("planRetry", () => {
  it("tries three times, each wait longer, then stops", () => {
    expect(waits(0)).toEqual([5_000, 15_000, 45_000]);
    expect(waits(0.5)).toEqual([10_000, 30_000, 82_500]);
  });

  it("starts again for a spike long after the last", () => {
    const last = { tries: 3, at: 0 };
    expect(planRetry(last, 60_000, 0).kind).toBe("stop");
    expect(planRetry(last, 11 * 60_000, 0)).toMatchObject({
      kind: "wait",
      ms: 5_000,
      record: { tries: 1 },
    });
  });
});

describe("the retry record", () => {
  it("reads back what it wrote", () => {
    const record = { tries: 2, at: 1_766_000_000_000 };
    expect(parseRetryRecord(formatRetryRecord(record))).toEqual(record);
  });

  it.each([null, "", "x y", "1", "-1 5", "1.5 5"])("ignores %j", (text) => {
    expect(parseRetryRecord(text)).toBeUndefined();
  });
});
