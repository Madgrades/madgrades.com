import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
import { ogCardHeight, ogCardWidth, renderGradeOgSvg } from "./og-card-svg.ts";
import {
  ogImageCacheControl,
  ogNotFoundResponse,
  ogPngResponse,
  renderOgPng,
} from "./og-renderer.ts";

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

describe("renderOgPng", () => {
  it("renders a valid 1200x630 PNG buffer", () => {
    const svg = renderGradeOgSvg({
      range: "Fall 2020 to Spring 2026",
      eyebrow: "COMP SCI 577",
      title: "Introduction to Algorithms",
      grades: gradesFromCounts({
        A: 400,
        AB: 200,
        B: 150,
        BC: 50,
        C: 30,
        D: 10,
        F: 10,
      }),
    });
    const png = renderOgPng(svg);
    expect(png.subarray(0, 8)).toEqual(pngSignature);
    // PNG IHDR chunk stores width at bytes 16..19 and height at bytes 20..23.
    expect(png.readUInt32BE(16)).toBe(ogCardWidth);
    expect(png.readUInt32BE(20)).toBe(ogCardHeight);
  });
});

describe("ogPngResponse and ogNotFoundResponse", () => {
  it("returns 200 image/png with 24h public cache headers", async () => {
    const svg = renderGradeOgSvg({
      range: "Fall 2020 to Spring 2026",
      eyebrow: "BIOLOGY · 12 COURSES",
      title: "Biology",
      grades: gradesFromCounts({
        A: 100,
        AB: 80,
        B: 70,
        BC: 30,
        C: 15,
        D: 3,
        F: 2,
      }),
    });
    const response = ogPngResponse(svg);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe(ogImageCacheControl);
    const body = Buffer.from(await response.arrayBuffer());
    expect(body.subarray(0, 8)).toEqual(pngSignature);
    expect(body.readUInt32BE(16)).toBe(1200);
    expect(body.readUInt32BE(20)).toBe(630);
  });

  it("returns 404 with private, no-store on missing entities", () => {
    const response = ogNotFoundResponse();
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
