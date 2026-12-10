import { describe, expect, it } from "vitest";
import {
  rimCapacity,
  rimFromRect,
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
    });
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

describe("trySettleFlake", () => {
  const rim: SnowRim = { id: 0, left: 100, right: 400, top: 200 };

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

  it("caps local stacking height so the dusting stays subtle", () => {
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
    const narrowRim: SnowRim = { id: 1, left: 100, right: 200, top: 200 };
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
});

describe("stirFlakesNearPointer", () => {
  const rim: SnowRim = { id: 0, left: 100, right: 400, top: 200 };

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
      expect(puffed.impulseY).toBeLessThan(-25);
      expect(puffed.impulseX).toBeGreaterThan(0);
    }
  });
});
