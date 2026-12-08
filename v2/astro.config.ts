import node from "@astrojs/node";
import preact from "@astrojs/preact";
import { defineConfig, envField } from "astro/config";
import { preloadPages } from "./integrations/preload-pages.ts";

// Server-rendered pages on Node, with Preact only for the islands that are
// dynamic in the browser (docs/DECISIONS.md).
export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [
    preact({ include: ["**/islands/**/*.tsx"] }),
    preloadPages(),
  ],
  // Read at run time (secret access), so one image runs anywhere.
  env: {
    schema: {
      API_URL: envField.string({ context: "server", access: "secret" }),
      SITE_KEY: envField.string({ context: "server", access: "secret" }),
      SITE_ORIGIN: envField.string({ context: "server", access: "secret" }),
      TRUSTED_PROXY: envField.boolean({ context: "server", access: "secret", default: false }),
      UPTIME_ROBOT_API_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      GA4_ID: envField.string({ context: "server", access: "secret", optional: true }),
      ADSENSE_CLIENT: envField.string({ context: "server", access: "secret", optional: true }),
      ADSENSE_SEARCH_SLOT: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },
  devToolbar: { enabled: false },
  // Every internal link starts loading when the pointer rests on it or it
  // gets focus (touchstart: src/site/prefetch-on-touch.ts). Where the browser
  // has the Speculation Rules API the page is prerendered, so a click shows
  // it at once; elsewhere it is prefetched into the HTTP cache
  // (docs/PERFORMANCE.md, "Click to first paint").
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  experimental: { clientPrerender: true },
  // Each page's CSS goes in its HTML, so first paint waits on no stylesheet
  // request. "auto" would inline nothing, as assetsInlineLimit below is 0.
  build: { inlineStylesheets: "always" },
  server: { port: 4321, host: true },
  security: { checkOrigin: true },
  vite: {
    build: { assetsInlineLimit: 0 },
  },
});
