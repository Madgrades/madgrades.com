import { describe, expect, it } from "vitest";
import {
  alignmentCenters,
  encodeQrMatrix,
  isFinder,
  isUnderLogo,
  logoBox,
  modulesPath,
  renderMadgradesQrSvg,
} from "./qr-code.ts";

describe("encodeQrMatrix", () => {
  it("encodes short and long URLs at valid QR versions with finder and timing patterns", () => {
    const shortMatrix = encodeQrMatrix("https://madgrades.com/courses/gxsj");
    expect(shortMatrix.version).toBe(4);
    expect(shortMatrix.size).toBe(33);

    // Top-left, top-right, and bottom-left 7x7 finder outer ring and 3x3 center.
    for (const [r0, c0] of [
      [0, 0],
      [0, shortMatrix.size - 7],
      [shortMatrix.size - 7, 0],
    ] as const) {
      expect(shortMatrix.dark(r0, c0)).toBe(true);
      expect(shortMatrix.dark(r0 + 1, c0 + 1)).toBe(false);
      expect(shortMatrix.dark(r0 + 3, c0 + 3)).toBe(true);
      expect(shortMatrix.dark(r0 + 6, c0 + 6)).toBe(true);
    }

    // Timing patterns on row 6 and col 6 alternate starting with dark at 8.
    for (let i = 8; i < shortMatrix.size - 8; i++) {
      expect(shortMatrix.dark(6, i)).toBe(i % 2 === 0);
      expect(shortMatrix.dark(i, 6)).toBe(i % 2 === 0);
    }

    // Fixed dark module at (size - 8, 8).
    expect(shortMatrix.dark(shortMatrix.size - 8, 8)).toBe(true);
  });

  it("handles long shortlist URLs with version >= 7 (including version info)", () => {
    const longUrl =
      "https://madgrades.com/shortlist?courses=gxsj,gmup,kxsx,qtum,bqbb,ixjw&view=cards&from=1202&to=1264";
    const matrix = encodeQrMatrix(longUrl);
    expect(matrix.version).toBeGreaterThanOrEqual(7);
    expect(matrix.size).toBe(matrix.version * 4 + 17);
    expect(alignmentCenters(matrix.version).length).toBeGreaterThanOrEqual(6);
  });

  it("produces deterministic matrices for identical URLs", () => {
    const url =
      "https://madgrades.com/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224";
    const a = encodeQrMatrix(url);
    const b = encodeQrMatrix(url);
    expect(a.size).toBe(b.size);
    for (let r = 0; r < a.size; r++) {
      for (let c = 0; c < a.size; c++) {
        expect(a.dark(r, c)).toBe(b.dark(r, c));
      }
    }
  });

  it("writes matching top-left and split format info copies with valid EC Level H indicator", () => {
    for (const url of [
      "https://madgrades.com/courses/gxsj",
      "https://madgrades.com/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224",
      "https://madgrades.com/shortlist?courses=gxsj,gmup,kxsx,qtum,bqbb,ixjw&view=cards&from=1202&to=1264",
    ]) {
      const m = encodeQrMatrix(url);
      const n = m.size;
      const bit = (r: number, c: number) => (m.dark(r, c) ? 1 : 0);

      // Read copy 1 (around top-left finder, bits 14..0).
      let copy1 = 0;
      for (let i = 0; i <= 5; i++) copy1 = (copy1 << 1) | bit(8, i);
      copy1 = (copy1 << 1) | bit(8, 7);
      copy1 = (copy1 << 1) | bit(8, 8);
      copy1 = (copy1 << 1) | bit(7, 8);
      for (let i = 5; i >= 0; i--) copy1 = (copy1 << 1) | bit(i, 8);

      // Read copy 2 (bottom-left + top-right, bits 14..0).
      let copy2 = 0;
      for (let i = 0; i <= 6; i++) copy2 = (copy2 << 1) | bit(n - 1 - i, 8);
      for (let i = 0; i <= 7; i++) copy2 = (copy2 << 1) | bit(8, n - 8 + i);

      expect(copy1).toBe(copy2);

      // Unmask format info with 0x5412: top 2 bits must be 0b10 (EC Level H),
      // and BCH(15,5) remainder mod 0x537 must be 0.
      const unmasked = copy1 ^ 0x5412;
      expect(unmasked >>> 13).toBe(0b10);
      let rem = unmasked;
      for (let i = 4; i >= 0; i--) {
        if ((rem & (1 << (i + 10))) !== 0) rem ^= 0x537 << i;
      }
      expect(rem).toBe(0);
    }
  });
});

describe("renderMadgradesQrSvg", () => {
  it("renders a Madgrades-themed SVG with quiet zone, red eyes, and black centered M badge", () => {
    const svg = renderMadgradesQrSvg("https://madgrades.com/courses/gxsj", {
      size: 200,
      label: "QR code for this page",
    });
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="QR code for this page"');
    expect(svg).toContain('viewBox="-3 -3 39 39"');
    expect(svg).toContain("var(--color-qr-bg)");
    expect(svg).toContain("var(--color-qr-ink)");
    expect(svg).toContain("var(--color-qr-eye)");
    expect(svg).toContain('fill="var(--color-qr-ink)" fill-rule="evenodd"');
  });

  it("clears the center logo area and excludes finder eyes from the data modules path", () => {
    const matrix = encodeQrMatrix("https://madgrades.com/courses/gxsj");
    const logo = logoBox(matrix.size);
    expect(logo.side % 2).toBe(1);
    expect(isUnderLogo(Math.floor(matrix.size / 2), Math.floor(matrix.size / 2), logo)).toBe(true);
    expect(isFinder(0, 0, matrix.size)).toBe(true);
    expect(isFinder(10, 10, matrix.size)).toBe(false);
    const path = modulesPath(matrix, logo);
    expect(path.startsWith("M")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
  });
});
