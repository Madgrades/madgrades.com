import { describe, expect, it } from "vitest";
import {
  bucketCount,
  capHeights,
  dustLedge,
  landOnLedge,
  ledgeEdge,
  type LedgeFlake,
} from "./snow-ledges.ts";

const always = () => 0;
const never = () => 0.99;

describe("ledgeEdge", () => {
  it("insets a card edge past its rounded corners, capped at 12px", () => {
    expect(
      ledgeEdge("edge", { left: 100, top: 50, width: 300, height: 80 }),
    ).toEqual({ left: 112, right: 388, top: 50 });
    expect(
      ledgeEdge("edge", { left: 0, top: 0, width: 100, height: 40 }),
    ).toEqual({ left: 8, right: 92, top: 0 });
  });

  it("insets a bar by its corner radius and text by a pixel", () => {
    expect(
      ledgeEdge("thin", { left: 10, top: 200, width: 88, height: 40 }),
    ).toEqual({ left: 13, right: 95, top: 200 });
    expect(
      ledgeEdge("text", { left: 10, top: 20, width: 140, height: 30 }),
    ).toEqual({ left: 11, right: 149, top: 20 });
  });

  it("skips hidden and tiny boxes", () => {
    expect(
      ledgeEdge("edge", { left: 0, top: 0, width: 0, height: 0 }),
    ).toBeNull();
    expect(
      ledgeEdge("text", { left: 0, top: 0, width: 1, height: 1 }),
    ).toBeNull();
    expect(
      ledgeEdge("thin", { left: 0, top: 0, width: 88, height: 0 }),
    ).toBeNull();
  });
});

describe("dustLedge", () => {
  const edge = { left: 0, right: 100, top: 0 };

  it("puts one flake on the bottom layer of each dusted bucket", () => {
    const flakes = dustLedge("edge", edge, always);
    expect(flakes).toHaveLength(bucketCount(edge));
    expect(flakes.every((flake) => flake.layer === 0)).toBe(true);
    expect(new Set(flakes.map((flake) => flake.bucket)).size).toBe(
      flakes.length,
    );
  });

  it("dusts nothing when every roll misses", () => {
    expect(dustLedge("text", edge, never)).toEqual([]);
  });

  it("keeps thin caps smaller than card flakes", () => {
    const thin = dustLedge("thin", edge, always);
    const card = dustLedge("edge", edge, always);
    expect(Math.max(...thin.map((flake) => flake.size))).toBeLessThan(
      Math.max(...card.map((flake) => flake.size)),
    );
  });
});

describe("landOnLedge", () => {
  const edge = { left: 100, right: 200, top: 0 };

  it("stacks on the bucket under the flake", () => {
    const first = landOnLedge("edge", edge, [], 110, 2, always);
    expect(first).toMatchObject({ bucket: 2, layer: 0 });
    const second = landOnLedge(
      "edge",
      edge,
      first === null ? [] : [first],
      111,
      2,
      always,
    );
    expect(second).toMatchObject({ bucket: 2, layer: 1 });
  });

  it("stops at the kind's layer limit so drifts stay thin", () => {
    const one = landOnLedge("thin", edge, [], 150, 2, always);
    expect(one).not.toBeNull();
    expect(
      landOnLedge("thin", edge, one === null ? [] : [one], 150, 2, always),
    ).toBeNull();
  });

  it("ignores flakes outside the edge", () => {
    expect(landOnLedge("edge", edge, [], 99, 2, always)).toBeNull();
    expect(landOnLedge("edge", edge, [], 201, 2, always)).toBeNull();
  });

  it("stops when the ledge is as full as its kind allows", () => {
    const buckets = bucketCount(edge);
    const full: LedgeFlake[] = Array.from({ length: buckets * 2 }, (_, i) => ({
      bucket: i % buckets,
      layer: Math.floor(i / buckets),
      jitter: 0,
      size: 2,
      tone: 0,
    }));
    expect(landOnLedge("text", edge, full, 150, 2, always)).toBeNull();
  });
});

describe("capHeights", () => {
  const edge = { left: 0, right: 20, top: 0 };

  it("is 0 over empty buckets and highest where flakes stack", () => {
    const flake = (bucket: number, layer: number): LedgeFlake => ({
      bucket,
      layer,
      jitter: 0,
      size: 2,
      tone: 0,
    });
    const heights = capHeights("edge", edge, [
      flake(1, 0),
      flake(1, 1),
      flake(3, 0),
    ]);
    expect(heights).toHaveLength(bucketCount(edge));
    expect(heights[0]).toBe(0);
    expect(heights[2]).toBe(0);
    expect(heights[1]).toBeGreaterThan(heights[3] ?? 0);
    expect(heights[3]).toBeGreaterThan(0);
  });

  it("is empty for a hidden ledge", () => {
    expect(capHeights("thin", null, [])).toEqual([]);
  });
});
