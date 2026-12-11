import { describe, expect, it } from "vitest";
import {
  namesAfter,
  parseFlagChange,
  readPostedForm,
  refusedFlagForm,
} from "./flag-change.ts";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    data.set(name, value);
  }
  return data;
}

describe("parseFlagChange", () => {
  const allowed = new Set(["gpa-trends"]);

  it("reads a flag row's form", () => {
    expect(
      parseFlagChange(form({ flag: "gpa-trends", on: "1" }), allowed),
    ).toEqual({ kind: "change", change: { name: "gpa-trends", on: true } });
    expect(
      parseFlagChange(form({ flag: "gpa-trends", on: "0" }), allowed),
    ).toEqual({ kind: "change", change: { name: "gpa-trends", on: false } });
  });

  it("refuses a form missing a field or with a bad one as malformed", () => {
    const malformed = { kind: "refused", refusal: "malformed" };
    for (const fields of [
      { flag: "gpa-trends" },
      { flag: "a_b", on: "1" },
      { on: "1" },
      { flag: "gpa-trends", on: "yes" },
      {},
    ]) {
      expect(
        parseFlagChange(form(fields), allowed),
        JSON.stringify(fields),
      ).toEqual(malformed);
    }
  });

  it("refuses a flag the page can't change", () => {
    expect(
      parseFlagChange(form({ flag: "demo-flag", on: "1" }), allowed),
    ).toEqual({ kind: "refused", refusal: "unknown flag" });
  });
});

describe("readPostedForm", () => {
  const url = "https://madgrades.com/labs";

  it("reads a urlencoded form", async () => {
    const posted = await readPostedForm(
      new Request(url, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
        },
        body: "flag=gpa-trends&on=1",
      }),
    );
    expect(posted?.get("flag")).toBe("gpa-trends");
  });

  it("is undefined for a post with no form body", async () => {
    const requests = [
      new Request(url, { method: "POST" }),
      new Request(url, { method: "POST", body: "flag=gpa-trends&on=1" }),
      new Request(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: '{"flag":"gpa-trends","on":"1"}',
      }),
      new Request(url, {
        method: "POST",
        headers: { "content-type": "multipart/form-data; boundary=x" },
        body: "not multipart",
      }),
    ];
    for (const request of requests) {
      expect(await readPostedForm(request)).toBeUndefined();
    }
  });
});

describe("refusedFlagForm", () => {
  it("answers junk with 400 and a bad flag with 422, never cached", () => {
    const junk = refusedFlagForm("malformed");
    expect(junk.status).toBe(400);
    expect(junk.headers.get("cache-control")).toBe("no-store");
    expect(refusedFlagForm("unknown flag").status).toBe(422);
  });
});

describe("namesAfter", () => {
  const allowed = new Set(["a", "b", "c"]);

  it("turns a flag on or off", () => {
    expect(namesAfter(["b"], { name: "a", on: true }, allowed)).toEqual([
      "a",
      "b",
    ]);
    expect(namesAfter(["a", "b"], { name: "a", on: false }, allowed)).toEqual([
      "b",
    ]);
  });

  it("never turns on a flag outside the allowed ones, and drops old ones", () => {
    expect(
      namesAfter(["gone", "a"], { name: "internal", on: true }, allowed),
    ).toEqual(["a"]);
  });
});
