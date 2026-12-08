import { writeFile } from "node:fs/promises";
import type { AstroIntegration } from "astro";

/** The built file that starts the server; run it in place of `entry.mjs`. */
export const startFile = "start.mjs";

const pagePrefix = "\0virtual:astro:page:src/";
const middleware = "\0virtual:astro:middleware";

/**
 * Writes `dist/server/start.mjs`, which loads the middleware and every
 * page's code, then starts the server. Astro loads them on a route's first
 * request, which cost the first visitor after a restart about 65 ms
 * (madgrades.com#195); loaded before listening, no visitor waits on it.
 */
export function preloadPages(): AstroIntegration {
  let serverDir: URL | undefined;
  let modules: string[] = [];
  return {
    name: "madgrades:preload-pages",
    hooks: {
      "astro:config:done": ({ config }) => {
        serverDir = config.build.server;
      },
      "astro:build:ssr": ({ manifest }) => {
        modules = Object.entries(manifest.entryModules)
          .filter(([id]) => id === middleware || id.startsWith(pagePrefix))
          .map(([, file]) => file);
      },
      "astro:build:done": async () => {
        if (serverDir === undefined || modules.length === 0) {
          throw new Error("preload-pages: no server build to preload");
        }
        const imports = modules
          .map((file) => `  import(${JSON.stringify(`./${file}`)}),`)
          .join("\n");
        await writeFile(
          new URL(startFile, serverDir),
          [
            "// Written by integrations/preload-pages.ts.",
            'process.env.ASTRO_NODE_AUTOSTART = "disabled";',
            'const { startServer } = await import("./entry.mjs");',
            "await Promise.all([",
            imports,
            "]);",
            "startServer().done.catch((error) => {",
            "  console.error(error);",
            "  process.exit(1);",
            "});",
            "",
          ].join("\n"),
        );
      },
    },
  };
}
