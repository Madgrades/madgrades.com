import { describe, expect, it } from "vitest";
import {
  dropCampaignParamsFromAddressBar,
  withoutCampaignParams,
} from "./campaign-params.ts";

describe("withoutCampaignParams", () => {
  it("drops the beta invite's tags and keeps the page's own query and hash", () => {
    const url = new URL(
      "https://beta.madgrades.com/search?query=calc&utm_source=madgrades.com&utm_medium=beta_invite#results",
    );
    expect(withoutCampaignParams(url).href).toBe(
      "https://beta.madgrades.com/search?query=calc#results",
    );
  });

  it("drops every utm_ tag, leaving no bare ?", () => {
    const url = new URL(
      "https://beta.madgrades.com/?utm_source=x&utm_campaign=y&utm_content=z",
    );
    expect(withoutCampaignParams(url).href).toBe("https://beta.madgrades.com/");
  });

  it("leaves an untagged URL as it was, encoding included", () => {
    const url = new URL("https://beta.madgrades.com/search?query=comp%20sci");
    expect(withoutCampaignParams(url).href).toBe(
      "https://beta.madgrades.com/search?query=comp%20sci",
    );
  });

  it("does not change the URL it was given", () => {
    const url = new URL("https://beta.madgrades.com/?utm_source=x");
    withoutCampaignParams(url);
    expect(url.href).toBe("https://beta.madgrades.com/?utm_source=x");
  });
});

describe("dropCampaignParamsFromAddressBar", () => {
  function fakeWindow(href: string) {
    const replaced: { state: unknown; url: string }[] = [];
    const state = { page: 1 };
    return {
      replaced,
      state,
      win: {
        location: { href },
        history: {
          state,
          replaceState(next: unknown, _unused: string, url: string | URL) {
            replaced.push({ state: next, url: String(url) });
          },
        },
      },
    };
  }

  it("rewrites a tagged address in place, keeping the history state", () => {
    const { win, replaced, state } = fakeWindow(
      "https://beta.madgrades.com/courses/abc?utm_source=madgrades.com&utm_medium=beta_invite",
    );
    dropCampaignParamsFromAddressBar(win);
    expect(replaced).toEqual([
      { state, url: "https://beta.madgrades.com/courses/abc" },
    ]);
  });

  it("leaves an untagged address alone", () => {
    const { win, replaced } = fakeWindow(
      "https://beta.madgrades.com/courses/abc?termCode=1262",
    );
    dropCampaignParamsFromAddressBar(win);
    expect(replaced).toEqual([]);
  });
});
