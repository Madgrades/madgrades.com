import { describe, expect, it } from "vitest";
import {
  evaluateFlags,
  formatLabsCookie,
  isCrawler,
  isLaunched,
  parseKillSwitch,
  parseLabsCookie,
  type FlagRequest,
  type FlagSettings,
} from "./flag-evaluation.ts";
import type { FlagDefinition, FlagName } from "./flag-registry.ts";
import { signOwnerCookie } from "./flag-signing.ts";

const message = { id: "test.message", message: "Test" };

function flag(name: string, stage: FlagDefinition["stage"]): FlagDefinition {
  return {
    name,
    description: name,
    owner: "test",
    stage,
    added: "2026-12-11",
    removal: "test",
  };
}

const registry: readonly FlagDefinition[] = [
  flag("unfinished", { kind: "internal" }),
  flag("also-unfinished", { kind: "internal" }),
  flag("trends", { kind: "labs", title: message, summary: message }),
  flag("shipped", { kind: "launched", launched: "2026-12-01" }),
];

const key = "k".repeat(32);
const now = 1_800_000_000;
const settings: FlagSettings = {
  registry,
  key,
  killSwitch: { kind: "none" },
};
const browser =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const stranger: FlagRequest = {
  userAgent: browser,
  ownerCookie: undefined,
  labsCookie: undefined,
  nowSeconds: now,
};
const owner: FlagRequest = {
  ...stranger,
  ownerCookie: signOwnerCookie(key, {
    names: ["unfinished", "trends", "shipped", "made-up"],
    expires: now + 60,
  }),
};

describe("evaluateFlags", () => {
  it("turns on only launched flags for a visitor who opted into nothing", () => {
    const flags = evaluateFlags(settings, stranger);
    expect([...flags.on]).toEqual(["shipped"]);
    expect(flags.optedIn).toEqual([]);
    expect(flags.owner).toBeUndefined();
  });

  it("turns on the internal flags a genuine owner cookie names, and no others", () => {
    const flags = evaluateFlags(settings, owner);
    expect([...flags.on].sort()).toEqual(["shipped", "unfinished"]);
    expect(flags.optedIn).toEqual(["unfinished"]);
    expect(flags.owner?.expires).toBe(now + 60);
  });

  it("ignores an owner cookie signed with another key, expired or garbled", () => {
    for (const ownerCookie of [
      signOwnerCookie("o".repeat(32), {
        names: ["unfinished"],
        expires: now + 60,
      }),
      signOwnerCookie(key, { names: ["unfinished"], expires: now }),
      "unfinished",
    ]) {
      const flags = evaluateFlags(settings, { ...stranger, ownerCookie });
      expect(flags.optedIn).toEqual([]);
      expect(flags.owner).toBeUndefined();
    }
  });

  it("turns on no internal flag on a server without the key", () => {
    const flags = evaluateFlags({ ...settings, key: undefined }, owner);
    expect(flags.optedIn).toEqual([]);
    expect(flags.owner).toBeUndefined();
  });

  it("treats an empty or short key as no key, so nobody can sign with it", () => {
    for (const weak of ["", "short"]) {
      const forged = signOwnerCookie(weak, {
        names: ["unfinished"],
        expires: now + 60,
      });
      const flags = evaluateFlags(
        { ...settings, key: weak },
        { ...stranger, ownerCookie: forged },
      );
      expect(flags.optedIn).toEqual([]);
    }
  });

  it("turns on labs flags a visitor opted into, never internal ones", () => {
    const flags = evaluateFlags(settings, {
      ...stranger,
      labsCookie: "trends_unfinished_also-unfinished",
    });
    expect(flags.optedIn).toEqual(["trends"]);
  });

  it("gives crawlers launched flags only, whatever cookies they send", () => {
    const flags = evaluateFlags(settings, {
      ...owner,
      userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1)",
      labsCookie: "trends",
    });
    expect([...flags.on]).toEqual(["shipped"]);
    expect(flags.optedIn).toEqual([]);
    expect(flags.owner).toBeUndefined();
  });

  it("turns off the flags the kill switch names, for everyone", () => {
    const killSwitch = parseKillSwitch(
      "unfinished, shipped",
      registry,
    ).killSwitch;
    const flags = evaluateFlags(
      { ...settings, killSwitch },
      { ...owner, labsCookie: "trends" },
    );
    expect([...flags.on]).toEqual(["trends"]);
    expect(flags.optedIn).toEqual(["trends"]);
  });

  it("turns off every flag with the kill switch at *", () => {
    const flags = evaluateFlags(
      { ...settings, killSwitch: { kind: "all" } },
      { ...owner, labsCookie: "trends" },
    );
    expect([...flags.on]).toEqual([]);
    expect(flags.optedIn).toEqual([]);
    // The owner can still reach /flags to see what is off.
    expect(flags.owner).toBeDefined();
  });
});

describe("parseKillSwitch", () => {
  it("is off when unset or blank", () => {
    expect(parseKillSwitch(undefined, registry)).toEqual({
      killSwitch: { kind: "none" },
      unknown: [],
    });
    expect(parseKillSwitch(" , ", registry).killSwitch).toEqual({
      kind: "none",
    });
  });

  it("names unknown flags for a warning instead of failing", () => {
    expect(parseKillSwitch("trends,tyop", registry)).toEqual({
      killSwitch: { kind: "names", names: new Set(["trends", "tyop"]) },
      unknown: ["tyop"],
    });
  });

  it("turns everything off with *", () => {
    expect(parseKillSwitch("trends,*", registry).killSwitch).toEqual({
      kind: "all",
    });
  });
});

describe("the labs cookie", () => {
  it("round-trips names, sorted and without repeats", () => {
    const value = formatLabsCookie(["trends", "b-flag", "trends"]);
    expect(value).toBe("b-flag_trends");
    expect(parseLabsCookie(value)).toEqual(["b-flag", "trends"]);
  });

  it("drops anything that is not a flag name", () => {
    expect(parseLabsCookie("trends_<script>_Upper__")).toEqual(["trends"]);
    expect(parseLabsCookie(undefined)).toEqual([]);
  });
});

describe("isLaunched", () => {
  const launched = (
    request: FlagRequest,
    killSwitch: FlagSettings["killSwitch"],
    name: string,
  ) =>
    isLaunched(
      evaluateFlags({ ...settings, killSwitch }, request),
      // The test registry's own names.
      name as FlagName,
    );

  it("is on for everyone, not only for a visitor who opted in", () => {
    const visitor = { ...stranger, labsCookie: "trends" };
    expect(launched(visitor, { kind: "none" }, "shipped")).toBe(true);
    expect(launched(visitor, { kind: "none" }, "trends")).toBe(false);
    expect(launched(stranger, { kind: "none" }, "trends")).toBe(false);
  });

  it("is off once the kill switch names it", () => {
    const killed = { kind: "names", names: new Set(["shipped"]) } as const;
    expect(launched(stranger, killed, "shipped")).toBe(false);
  });
});

describe("isCrawler", () => {
  it("knows search engines, link previews and AI crawlers", () => {
    for (const agent of [
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "facebookexternalhit/1.1",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2)",
      "WhatsApp/2.23",
    ]) {
      expect(isCrawler(agent)).toBe(true);
    }
  });

  it("lets browsers through, and treats a missing agent as a browser", () => {
    expect(isCrawler(browser)).toBe(false);
    expect(isCrawler(null)).toBe(false);
  });

  it("tells a Cubot phone from a crawler that names one", () => {
    const phone = "Mozilla/5.0 (Linux; Android 12; CUBOT P60) Chrome/126.0";
    expect(isCrawler(phone)).toBe(false);
    expect(isCrawler(`${phone} (compatible; Googlebot/2.1)`)).toBe(true);
  });
});
