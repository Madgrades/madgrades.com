import { describe, expect, it } from "vitest";
import { shortlistSharePath } from "../shortlist/shortlist.ts";
import { buildShareUrl, displayUrlParts } from "./share-url.ts";

describe("buildShareUrl", () => {
  it("preserves entity path and active course filters", () => {
    const url = buildShareUrl(
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?instructorId=0005703142&termCode=1224",
    );
    expect(url).toBe(
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?instructorId=0005703142&termCode=1224",
    );
  });

  it("preserves compareWith and baseline parameters", () => {
    expect(
      buildShareUrl(
        "https://madgrades.com/courses/gxsj/introduction-to-algorithms?compareWith=gmup&range=5y",
      ),
    ).toBe(
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?compareWith=gmup&range=5y",
    );
    expect(
      buildShareUrl(
        "https://madgrades.com/courses/gxsj/introduction-to-algorithms?baseline=subject",
      ),
    ).toBe(
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?baseline=subject",
    );
  });

  it("appends a non-default timeframe when not already in the URL", () => {
    expect(
      buildShareUrl(
        "https://madgrades.com/courses/gxsj/introduction-to-algorithms",
        { kind: "preset", preset: "5y" },
      ),
    ).toBe(
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=5y",
    );
    expect(
      buildShareUrl(
        "https://madgrades.com/subjects/266/computer-sciences?levels=200",
        { kind: "custom", fromCode: 1202, toCode: 1264 },
      ),
    ).toBe(
      "https://madgrades.com/subjects/266/computer-sciences?levels=200&from=1202&to=1264",
    );
  });

  it("does not override an explicit URL timeframe or single-term filter", () => {
    expect(
      buildShareUrl(
        "https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=10y",
        { kind: "preset", preset: "5y" },
      ),
    ).toBe(
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=10y",
    );
    expect(
      buildShareUrl(
        "https://madgrades.com/courses/kxsx/general-physics?termCode=1224",
        { kind: "preset", preset: "5y" },
      ),
    ).toBe(
      "https://madgrades.com/courses/kxsx/general-physics?termCode=1224",
    );
  });

  it("omits default all-time timeframe and strips URL hashes", () => {
    expect(
      buildShareUrl(
        "https://madgrades.com/instructors/kvme/jeff-henriques#courses",
        { kind: "preset", preset: "all" },
      ),
    ).toBe("https://madgrades.com/instructors/kvme/jeff-henriques");
  });

  it("works with shortlist share paths preserving courses, view, and timeframe", () => {
    const path = shortlistSharePath(["gxsj", "gmup"], "cards", {
      kind: "preset",
      preset: "5y",
    });
    expect(buildShareUrl(`https://madgrades.com${path}`)).toBe(
      "https://madgrades.com/shortlist?courses=gxsj,gmup&view=cards&range=5y",
    );
  });
});

describe("displayUrlParts", () => {
  it("drops the scheme and keeps the last characters of the path whole", () => {
    expect(
      displayUrlParts(
        "https://madgrades.com/courses/kxsx/general-physics?termCode=1224",
      ),
    ).toEqual({
      host: "madgrades.com",
      head: "/courses/kxsx/general-physics?termC",
      tail: "ode=1224",
    });
  });

  it("shows a bare host on its own", () => {
    expect(displayUrlParts("https://madgrades.com/")).toEqual({
      host: "madgrades.com",
      head: "",
      tail: "",
    });
  });

  it("splits a short path in half", () => {
    expect(displayUrlParts("http://localhost:4321/ab")).toEqual({
      host: "localhost:4321",
      head: "/a",
      tail: "b",
    });
  });
});
