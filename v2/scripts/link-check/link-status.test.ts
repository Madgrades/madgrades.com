import {
  deadLinksIssueBody,
  describeProbe,
  isDead,
  refusesHead,
} from "./link-status.ts";

describe("refusesHead", () => {
  it("asks again with GET on 403, 405 and 501 only", () => {
    expect([403, 405, 501].map(refusesHead)).toEqual([true, true, true]);
    expect([200, 404, 500].map(refusesHead)).toEqual([false, false, false]);
  });
});

describe("isDead", () => {
  it("fails 4xx, 5xx and no answer", () => {
    expect(isDead({ kind: "answered", status: 200 })).toBe(false);
    expect(isDead({ kind: "answered", status: 399 })).toBe(false);
    expect(isDead({ kind: "answered", status: 404 })).toBe(true);
    expect(isDead({ kind: "answered", status: 503 })).toBe(true);
    expect(isDead({ kind: "unreachable", reason: "ENOTFOUND" })).toBe(true);
  });
});

describe("deadLinksIssueBody", () => {
  it("lists each dead link with its status and a page, and pages that failed", () => {
    const body = deadLinksIssueBody({
      dead: [
        {
          url: "https://a.example/gone",
          probe: { kind: "answered", status: 404 },
          page: "https://beta.madgrades.com/courses/dfpf",
        },
        {
          url: "https://b.example/",
          probe: { kind: "unreachable", reason: "getaddrinfo ENOTFOUND" },
          page: "https://beta.madgrades.com/majors/x",
        },
      ],
      unloaded: [
        {
          page: "https://beta.madgrades.com/subjects/1",
          probe: { kind: "answered", status: 502 },
        },
      ],
      checked: 120,
      pages: 199,
      site: "https://beta.madgrades.com",
      runUrl: "https://github.com/Madgrades/madgrades.com/actions/runs/1",
    });
    expect(body).toContain("found 2 of 120 outbound links dead on 199 pages");
    expect(body).toContain(
      "- https://a.example/gone: 404, on https://beta.madgrades.com/courses/dfpf",
    );
    expect(body).toContain(
      "- https://b.example/: no answer (getaddrinfo ENOTFOUND), on https://beta.madgrades.com/majors/x",
    );
    expect(body).toContain(
      "## Pages the check could not load\n\n- https://beta.madgrades.com/subjects/1: 502",
    );
    expect(body).toContain(
      "Last run: https://github.com/Madgrades/madgrades.com/actions/runs/1",
    );
    expect(body).not.toContain(String.fromCodePoint(0x2014));
  });

  it("describes a probe", () => {
    expect(describeProbe({ kind: "answered", status: 410 })).toBe("410");
  });
});
