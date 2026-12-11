import { describe, expect, it } from "vitest";
import { classicChoiceHref, offersClassic } from "./rollout.ts";

describe("offersClassic", () => {
  const page = new URL("http://localhost:8080/courses/gxsj");

  it("offers classic on madgrades.com, whatever the request's host", () => {
    expect(offersClassic("https://madgrades.com", page, false)).toBe(true);
  });

  it("never offers it on the beta or another host", () => {
    for (const origin of [
      "https://beta.madgrades.com",
      "https://staging.madgrades.com",
    ]) {
      expect(
        offersClassic(origin, new URL(`${page.href}?rollout=1`), false),
      ).toBe(false);
    }
  });

  it("offers it locally only with ?rollout=1", () => {
    expect(offersClassic("http://localhost:4321", page, false)).toBe(false);
    expect(
      offersClassic(
        "http://localhost:4321",
        new URL(`${page.href}?rollout=1`),
        false,
      ),
    ).toBe(true);
  });
});

describe("classicChoiceHref", () => {
  it("adds variant=classic and keeps the page's own parameters", () => {
    expect(
      classicChoiceHref(new URL("http://localhost/search?query=math&page=2")),
    ).toBe("/search?query=math&page=2&variant=classic");
  });

  it("replaces an earlier variant and drops the local preview switch", () => {
    expect(
      classicChoiceHref(
        new URL("http://localhost/courses/gxsj?rollout=1&variant=new"),
      ),
    ).toBe("/courses/gxsj?variant=classic");
  });
});
