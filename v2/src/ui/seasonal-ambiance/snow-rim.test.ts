import { describe, expect, it } from "vitest";
import {
  MAX_STIR_PER_EVENT,
  STIR_RADIUS_PX,
  heroMoundHeight,
  rimCapacity,
  rimFromRect,
  seedHeroMounds,
  spawnRimSpillFlake,
  stirFlakesNearPointer,
  trySettleFlake,
  type SettledFlake,
  type SnowRim,
} from "./snow-rim.ts";

describe("rimFromRect", () => {
  it("insets past rounded pill corners for visible search boxes", () => {
    const rim = rimFromRect(
      0,
      { left: 100, top: 200, width: 400, height: 48 },
      1280,
      800,
    );
    expect(rim).toEqual({
      id: 0,
      left: 121.6,
      right: 478.4,
      top: 200,
      isHero: false,
    });
  });

  it("marks hero rims when requested", () => {
    const rim = rimFromRect(
      1,
      { left: 80, top: 320, width: 520, height: 52 },
      1280,
      800,
      true,
    );
    expect(rim?.isHero).toBe(true);
  });

  it("returns null for hidden or off-screen boxes", () => {
    expect(
      rimFromRect(0, { left: 0, top: 0, width: 0, height: 0 }, 1280, 800),
    ).toBeNull();
    expect(
      rimFromRect(
        0,
        { left: 100, top: -60, width: 300, height: 48 },
        1280,
        800,
      ),
    ).toBeNull();
    expect(
      rimFromRect(
        0,
        { left: 100, top: 820, width: 300, height: 48 },
        1280,
        800,
      ),
    ).toBeNull();
  });
});

describe("heroMoundHeight and seedHeroMounds", () => {
  const heroRim: SnowRim = {
    id: 0,
    left: 100,
    right: 540,
    top: 320,
    isHero: true,
  };

  it("tapers smoothly to 0px at both ends and peaks between 10px and 16px", () => {
    expect(heroMoundHeight(0)).toBe(0);
    expect(heroMoundHeight(1)).toBe(0);
    expect(heroMoundHeight(0.02)).toBeLessThan(2);
    expect(heroMoundHeight(0.98)).toBeLessThan(2);

    const samples = Array.from({ length: 100 }, (_, i) =>
      heroMoundHeight(i / 100),
    );
    const peak = Math.max(...samples);
    expect(peak).toBeGreaterThanOrEqual(10);
    expect(peak).toBeLessThanOrEqual(16);
  });

  it("returns no pre-seeded mounds for non-hero rims", () => {
    const headerRim: SnowRim = {
      id: 1,
      left: 100,
      right: 400,
      top: 40,
      isHero: false,
    };
    expect(seedHeroMounds(headerRim, () => 0.5)).toEqual([]);
  });

  it("pre-seeds layered particulate snow mounds along a hero rim", () => {
    const seeded = seedHeroMounds(heroRim, () => 0.5);
    expect(seeded.length).toBeGreaterThan(100);

    const span = heroRim.right - heroRim.left;
    const edgeFlakes = seeded.filter(
      (f) => f.offsetX < span * 0.06 || f.offsetX > span * 0.94,
    );
    const middleFlakes = seeded.filter(
      (f) => f.offsetX >= span * 0.3 && f.offsetX <= span * 0.7,
    );
    const maxEdgeHeight = Math.max(0, ...edgeFlakes.map((f) => f.offsetY));
    const maxMiddleHeight = Math.max(...middleFlakes.map((f) => f.offsetY));

    expect(maxEdgeHeight).toBeLessThan(maxMiddleHeight * 0.5);
    expect(maxMiddleHeight).toBeGreaterThanOrEqual(10);
    expect(maxMiddleHeight).toBeLessThanOrEqual(17);
  });
});

describe("spawnRimSpillFlake", () => {
  const heroRim: SnowRim = {
    id: 0,
    left: 100,
    right: 540,
    top: 320,
    isHero: true,
  };

  it("spawns wispy flakes spilling outward from the left and right shoulders", () => {
    const leftSpill = spawnRimSpillFlake(heroRim, () => 0.2);
    expect(leftSpill.x).toBeGreaterThanOrEqual(heroRim.left - 2);
    expect(leftSpill.x).toBeLessThanOrEqual(heroRim.left + 16);
    expect(leftSpill.impulseX).toBeLessThan(0);

    const rightSpill = spawnRimSpillFlake(heroRim, () => 0.8);
    expect(rightSpill.x).toBeLessThanOrEqual(heroRim.right + 2);
    expect(rightSpill.x).toBeGreaterThanOrEqual(heroRim.right - 16);
    expect(rightSpill.impulseX).toBeGreaterThan(0);
  });
});

describe("trySettleFlake", () => {
  const rim: SnowRim = {
    id: 0,
    left: 100,
    right: 400,
    top: 200,
    isHero: false,
  };

  it("settles a downward flake crossing the top rim", () => {
    const flake = trySettleFlake(250, 198, 201, 2.5, 0, [rim], []);
    expect(flake).toEqual({
      rimId: 0,
      offsetX: 150,
      offsetY: 0.6,
      size: 2.5,
      tone: 0,
    });
  });

  it("ignores flakes outside the rim or moving upward", () => {
    expect(trySettleFlake(50, 198, 201, 2.5, 0, [rim], [])).toBeNull();
    expect(trySettleFlake(250, 202, 199, 2.5, 0, [rim], [])).toBeNull();
    expect(trySettleFlake(250, 150, 160, 2.5, 0, [rim], [])).toBeNull();
  });

  it("caps local stacking height so header dusting stays subtle", () => {
    const settled: SettledFlake[] = [];
    for (let i = 0; i < 3; i++) {
      const next = trySettleFlake(250, 198, 201, 2, 1, [rim], settled);
      expect(next).not.toBeNull();
      if (next !== null) {
        settled.push(next);
      }
    }
    expect(settled).toHaveLength(3);
    expect(settled[0]?.offsetY).toBeCloseTo(0.6);
    expect(settled[1]?.offsetY).toBeCloseTo(1.95);
    expect(settled[2]?.offsetY).toBeCloseTo(3.3);
    expect(trySettleFlake(250, 198, 201, 2, 1, [rim], settled)).toBeNull();
  });

  it("respects total per-rim capacity", () => {
    const narrowRim: SnowRim = {
      id: 1,
      left: 100,
      right: 200,
      top: 200,
      isHero: false,
    };
    const cap = rimCapacity(narrowRim);
    const full: SettledFlake[] = Array.from({ length: cap }, (_, i) => ({
      rimId: 1,
      offsetX: i * 10,
      offsetY: 0.6,
      size: 2,
      tone: 0,
    }));
    expect(trySettleFlake(195, 198, 201, 2, 0, [narrowRim], full)).toBeNull();
  });

  it("rebuilds snow on a hero rim up to the mound profile", () => {
    const heroRim: SnowRim = {
      id: 2,
      left: 100,
      right: 540,
      top: 320,
      isHero: true,
    };
    const landed = trySettleFlake(285, 305, 315, 2, 0, [heroRim], []);
    expect(landed).not.toBeNull();
    expect(landed?.rimId).toBe(2);
  });
});

describe("stirFlakesNearPointer", () => {
  const rim: SnowRim = {
    id: 0,
    left: 100,
    right: 400,
    top: 200,
    isHero: false,
  };

  it("stirs nearby settled flakes upward and leaves distant flakes resting", () => {
    const settled: SettledFlake[] = [
      { rimId: 0, offsetX: 50, offsetY: 0.6, size: 2, tone: 0 }, // x = 150
      { rimId: 0, offsetX: 250, offsetY: 0.6, size: 2.5, tone: 1 }, // x = 350
    ];
    const result = stirFlakesNearPointer(
      { x: 140, y: 205, vx: 80 },
      [rim],
      settled,
      () => 0.5,
    );

    expect(result.remaining).toHaveLength(1);
    expect(result.remaining[0]?.offsetX).toBe(250);

    expect(result.stirred).toHaveLength(1);
    const puffed = result.stirred[0];
    expect(puffed).toBeDefined();
    if (puffed !== undefined) {
      expect(puffed.x).toBe(150);
      expect(puffed.y).toBeCloseTo(199.4);
      expect(puffed.impulseY).toBeLessThan(-18);
      expect(puffed.impulseX).toBeGreaterThan(0);
    }
  });

  it("uses a tight brush radius and peels only outer/top flakes per frame", () => {
    expect(STIR_RADIUS_PX).toBeGreaterThanOrEqual(24);
    expect(STIR_RADIUS_PX).toBeLessThanOrEqual(28);

    const heroRim: SnowRim = {
      id: 0,
      left: 100,
      right: 540,
      top: 320,
      isHero: true,
    };
    const seeded = seedHeroMounds(heroRim, () => 0.5);
    const result = stirFlakesNearPointer(
      { x: 320, y: 308, vx: 120 },
      [heroRim],
      seeded,
      () => 0.2,
    );

    // Feathery peel: only a small handful of top flakes puff off per frame.
    expect(result.stirred.length).toBeGreaterThan(0);
    expect(result.stirred.length).toBeLessThanOrEqual(MAX_STIR_PER_EVENT);
    expect(result.remaining.length + result.stirred.length).toBe(seeded.length);

    // Deep buried flakes directly under the pointer stay intact on a single pass.
    const buriedUnderPointer = result.remaining.filter(
      (f) => Math.abs(heroRim.left + f.offsetX - 320) < 12 && f.offsetY < 5,
    );
    expect(buriedUnderPointer.length).toBeGreaterThan(0);
  });

  it("never deletes settled flakes beyond the available puff particle budget", () => {
    const heroRim: SnowRim = {
      id: 0,
      left: 100,
      right: 540,
      top: 320,
      isHero: true,
    };
    const seeded = seedHeroMounds(heroRim, () => 0.5);

    const capped = stirFlakesNearPointer(
      { x: 320, y: 308, vx: 120 },
      [heroRim],
      seeded,
      () => 0.1,
      3,
    );
    expect(capped.stirred).toHaveLength(3);
    expect(capped.remaining.length + capped.stirred.length).toBe(seeded.length);

    const zeroBudget = stirFlakesNearPointer(
      { x: 320, y: 308, vx: 120 },
      [heroRim],
      seeded,
      () => 0.1,
      0,
    );
    expect(zeroBudget.stirred).toHaveLength(0);
    expect(zeroBudget.remaining).toHaveLength(seeded.length);
  });

  it("preserves settled flakes on rims currently scrolled off-screen", () => {
    const offscreenFlake: SettledFlake = {
      rimId: 99,
      offsetX: 40,
      offsetY: 5,
      size: 2,
      tone: 0,
    };
    const result = stirFlakesNearPointer(
      { x: 140, y: 205, vx: 80 },
      [rim],
      [offscreenFlake],
      () => 0.1,
    );
    expect(result.stirred).toHaveLength(0);
    expect(result.remaining).toEqual([offscreenFlake]);
  });
});
