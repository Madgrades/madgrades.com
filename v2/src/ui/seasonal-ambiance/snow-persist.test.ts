// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SNOW_SNAPSHOT_CAP,
  SNOW_SNAPSHOT_KEY,
  parseSnapshot,
  readSnapshot,
  restoreHeaderFlakes,
  restoreHeroFlakes,
  snapshotSnow,
  writeSnapshot,
  type RimInfo,
  type SnowSnapshot,
} from "./snow-persist.ts";
import {
  seedHeroMounds,
  stirFlakesNearPointer,
  type SettledFlake,
  type SnowRim,
} from "./snow-rim.ts";

describe("snapshotSnow and parseSnapshot", () => {
  it("normalizes settled offsets by rim width and falling flakes by viewport", () => {
    const rimInfo = new Map<number, RimInfo>([
      [0, { role: "hero", span: 400 }],
      [1, { role: "header", span: 200 }],
    ]);
    const settled: SettledFlake[] = [
      { rimId: 0, offsetX: 100, offsetY: 8.5, size: 2.1, tone: 0 },
      { rimId: 1, offsetX: 150, offsetY: 1.9, size: 1.8, tone: 1 },
    ];
    const falling = [{ x: 320, y: 400, size: 2.4, tone: 0 as const }];

    const snap = snapshotSnow(
      rimInfo,
      settled,
      falling,
      { width: 1280, height: 800 },
      null,
    );

    expect(snap.hero).toEqual([{ u: 0.25, y: 8.5, size: 2.1, tone: 0 }]);
    expect(snap.header).toEqual([{ u: 0.75, y: 1.9, size: 1.8, tone: 1 }]);
    expect(snap.falling).toEqual([{ fx: 0.25, fy: 0.5, size: 2.4, tone: 0 }]);

    const roundTripped = parseSnapshot(JSON.stringify(snap));
    expect(roundTripped).toEqual(snap);
  });

  it("caps total saved flakes at SNOW_SNAPSHOT_CAP", () => {
    const heroRim: SnowRim = {
      id: 0,
      left: 100,
      right: 540,
      top: 320,
      isHero: true,
    };
    const seeded = seedHeroMounds(heroRim, () => 0.5);
    expect(seeded.length).toBeGreaterThan(SNOW_SNAPSHOT_CAP);

    const rimInfo = new Map<number, RimInfo>([
      [0, { role: "hero", span: heroRim.right - heroRim.left }],
    ]);
    const falling = Array.from({ length: 40 }, (_, i) => ({
      x: i * 20,
      y: i * 15,
      size: 2,
      tone: 0 as const,
    }));

    const snap = snapshotSnow(
      rimInfo,
      seeded,
      falling,
      { width: 1280, height: 800 },
      null,
    );
    const total = (snap.hero?.length ?? 0) + snap.falling.length;
    expect(total).toBeLessThanOrEqual(SNOW_SNAPSHOT_CAP);
    expect(snap.hero?.length ?? 0).toBeGreaterThan(0);
    expect(snap.falling.length).toBeGreaterThan(0);
  });

  it("preserves hero snow from previous snapshot when current page only has a header rim", () => {
    const previous: SnowSnapshot = {
      hero: [{ u: 0.5, y: 12, size: 2, tone: 0 }],
      header: null,
      falling: [],
    };
    const rimInfo = new Map<number, RimInfo>([
      [0, { role: "header", span: 240 }],
    ]);
    const settled: SettledFlake[] = [
      { rimId: 0, offsetX: 120, offsetY: 0.6, size: 2, tone: 1 },
    ];

    const snap = snapshotSnow(
      rimInfo,
      settled,
      [],
      { width: 1280, height: 800 },
      previous,
    );
    expect(snap.hero).toEqual(previous.hero);
    expect(snap.header).toEqual([{ u: 0.5, y: 0.6, size: 2, tone: 1 }]);
  });

  it("returns null for malformed JSON and drops out-of-range entries", () => {
    expect(parseSnapshot(null)).toBeNull();
    expect(parseSnapshot("")).toBeNull();
    expect(parseSnapshot("{not json")).toBeNull();
    expect(parseSnapshot("42")).toBeNull();

    const parsed = parseSnapshot(
      JSON.stringify({
        hero: [
          { u: 0.4, y: 5, size: 2, tone: 0 },
          { u: 1.5, y: 5, size: 2, tone: 0 },
          { u: 0.4, y: -1, size: 2, tone: 0 },
          { u: 0.4, y: 5, size: 2, tone: 2 },
        ],
        header: null,
        falling: [
          { fx: 0.5, fy: 0.5, size: 2, tone: 1 },
          { fx: 5, fy: 0.5, size: 2, tone: 1 },
        ],
      }),
    );
    expect(parsed).toEqual({
      hero: [{ u: 0.4, y: 5, size: 2, tone: 0 }],
      header: null,
      falling: [{ fx: 0.5, fy: 0.5, size: 2, tone: 1 }],
    });
  });
});

describe("restoreHeaderFlakes and restoreHeroFlakes", () => {
  it("rescales saved header flakes onto a new rim width", () => {
    const rim: SnowRim = {
      id: 3,
      left: 50,
      right: 350,
      top: 40,
      isHero: false,
    };
    const restored = restoreHeaderFlakes(
      [{ u: 0.5, y: 1.9, size: 2.2, tone: 1 }],
      rim,
    );
    expect(restored).toEqual([
      { rimId: 3, offsetX: 150, offsetY: 1.9, size: 2.2, tone: 1 },
    ]);
  });

  it("restores full hero mounds and preserves pointer-scooped hollows across pages", () => {
    const heroRim: SnowRim = {
      id: 0,
      left: 100,
      right: 540,
      top: 320,
      isHero: true,
    };
    const span = heroRim.right - heroRim.left;
    const seeded = seedHeroMounds(heroRim, () => 0.5);
    // Simulate brushing back and forth over the center mound to carve a hollow.
    let remaining = seeded;
    for (let pass = 0; pass < 12; pass++) {
      remaining = stirFlakesNearPointer(
        { x: 320, y: 312, vx: 100 },
        [heroRim],
        remaining,
        () => 0.2,
      ).remaining;
    }

    const snap = snapshotSnow(
      new Map([[0, { role: "hero", span }]]),
      remaining,
      [],
      { width: 1280, height: 800 },
      null,
    );
    expect(snap.hero).not.toBeNull();

    const restored = restoreHeroFlakes(snap.hero ?? [], heroRim, () => 0.5);
    const centerRestored = restored.filter(
      (f) => f.offsetX >= span * 0.48 && f.offsetX <= span * 0.52,
    );
    const sideRestored = restored.filter(
      (f) => f.offsetX >= span * 0.14 && f.offsetX <= span * 0.24,
    );
    const maxCenterY = Math.max(0, ...centerRestored.map((f) => f.offsetY));
    const maxSideY = Math.max(0, ...sideRestored.map((f) => f.offsetY));
    expect(maxCenterY).toBeLessThan(maxSideY * 0.6);
    expect(sideRestored.length).toBeGreaterThan(10);
  });
});

describe("readSnapshot and writeSnapshot", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("round-trips through sessionStorage", () => {
    const snap: SnowSnapshot = {
      hero: [{ u: 0.5, y: 10, size: 2, tone: 0 }],
      header: [],
      falling: [{ fx: 0.2, fy: 0.8, size: 1.8, tone: 1 }],
    };
    writeSnapshot(snap);
    expect(sessionStorage.getItem(SNOW_SNAPSHOT_KEY)).not.toBeNull();
    expect(readSnapshot()).toEqual(snap);
  });

  it("guards against sessionStorage errors", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });

    expect(readSnapshot()).toBeNull();
    expect(() => {
      writeSnapshot({ hero: null, header: null, falling: [] });
    }).not.toThrow();
  });
});
