import { cp } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/**
 * Copies the bundled OG card TTF fonts into `dist/server/og-fonts` at build
 * time so the distroless production image (which ships only `dist/` and
 * `node_modules/`, with no system fonts) can render OG PNGs deterministically.
 */
export function copyOgFonts(): AstroIntegration {
  let serverDir: URL | undefined;
  return {
    name: "madgrades:copy-og-fonts",
    hooks: {
      "astro:config:done": ({ config }) => {
        serverDir = config.build.server;
      },
      "astro:build:done": async () => {
        if (serverDir === undefined) {
          throw new Error("copy-og-fonts: server build directory is unset");
        }
        const sourceDir = fileURLToPath(
          new URL("../src/site/og/fonts", import.meta.url),
        );
        const targetDir = fileURLToPath(new URL("og-fonts", serverDir));
        await cp(sourceDir, targetDir, { recursive: true });
      },
    },
  };
}
