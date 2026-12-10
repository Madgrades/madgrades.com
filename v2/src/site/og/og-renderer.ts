import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { noStoreCacheControl } from "../cache-control.ts";

/** Aggressive public caching for generated Open Graph PNG cards (24 hours). */
export const ogImageCacheControl = "public, max-age=86400";

const fontFileNames = [
  "SourceSerif4-Bold.ttf",
  "SourceSans3-Regular.ttf",
  "SourceSans3-SemiBold.ttf",
  "SourceSans3-Bold.ttf",
] as const;

let cachedFontFiles: readonly string[] | undefined;

/**
 * Locates the bundled TTF font files in either the built server output
 * (`dist/server/og-fonts`) or the source tree (`src/site/og/fonts`).
 */
function resolveFontFiles(): readonly string[] {
  if (cachedFontFiles !== undefined) {
    return cachedFontFiles;
  }
  const candidates = [
    fileURLToPath(new URL("./fonts", import.meta.url)),
    join(process.cwd(), "dist/server/og-fonts"),
    join(process.cwd(), "src/site/og/fonts"),
  ];
  const dir = candidates.find((candidate) =>
    existsSync(join(candidate, fontFileNames[0])),
  );
  if (dir === undefined) {
    throw new Error(
      `OG font directory not found (checked: ${candidates.join(", ")})`,
    );
  }
  cachedFontFiles = fontFileNames.map((name) => join(dir, name));
  return cachedFontFiles;
}

/** Renders an Open Graph SVG string to a crisp PNG buffer using Resvg. */
export function renderOgPng(svg: string): Buffer {
  const fontFiles = resolveFontFiles();
  const resvg = new Resvg(svg, {
    fitTo: { mode: "original" },
    font: {
      loadSystemFonts: false,
      fontFiles: [...fontFiles],
      defaultFontFamily: "Source Sans 3",
      serifFamily: "Source Serif 4",
      sansSerifFamily: "Source Sans 3",
    },
  });
  return resvg.render().asPng();
}

/** Builds a 200 PNG response with 24-hour public caching. */
export function ogPngResponse(svg: string): Response {
  const png = renderOgPng(svg);
  return new Response(new Uint8Array(png), {
    status: 200,
    headers: {
      "content-type": "image/png",
      "cache-control": ogImageCacheControl,
    },
  });
}

/** Builds a clean 404 response for missing or invalid OG image codes. */
export function ogNotFoundResponse(): Response {
  return new Response("Not Found", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": noStoreCacheControl,
    },
  });
}
