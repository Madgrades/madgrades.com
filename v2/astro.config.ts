import node from "@astrojs/node";
import preact from "@astrojs/preact";
import { defineConfig, envField } from "astro/config";
import { analyticsKinds } from "./src/site/analytics.ts";
import { minFlagKeyLength } from "./src/site/flags/flag-signing.ts";
import { siteEnvironments } from "./src/site/readiness/features.ts";
import { copyOgFonts } from "./integrations/copy-og-fonts.ts";
import { islandRuntimeChunk } from "./integrations/island-runtime-chunk.ts";
import { preloadPages } from "./integrations/preload-pages.ts";

// Server-rendered pages on Node, with Preact only for the islands that are
// dynamic in the browser (docs/DECISIONS.md).
export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [
    preact({ include: ["**/islands/**/*.tsx"] }),
    preloadPages(),
    copyOgFonts(),
    islandRuntimeChunk(),
  ],
  // Read at run time (secret access), so one image runs anywhere.
  env: {
    schema: {
      // dev, beta or production. Beta and production refuse to start
      // without the feature settings below (UPTIME_ROBOT_API_KEY, GA4_ID,
      // ADSENSE_*), which stay optional in dev and tests
      // (src/site/readiness/features.ts). Madgrades/dockerfiles pins it per
      // environment.
      MADGRADES_ENV: envField.enum({
        context: "server",
        access: "secret",
        values: [...siteEnvironments],
        default: "dev",
      }),
      API_URL: envField.string({ context: "server", access: "secret" }),
      SITE_KEY: envField.string({ context: "server", access: "secret" }),
      SITE_ORIGIN: envField.string({ context: "server", access: "secret" }),
      TRUSTED_PROXY: envField.boolean({
        context: "server",
        access: "secret",
        default: false,
      }),
      UPTIME_ROBOT_API_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      // The API monitor's id (not secret); the key above reads every monitor.
      UPTIME_ROBOT_MONITOR_ID: envField.number({
        context: "server",
        access: "secret",
        int: true,
        default: 804988197,
      }),
      GA4_ID: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      // gtag.js (with GA4_ID) or off (src/site/analytics.ts).
      ANALYTICS: envField.enum({
        context: "server",
        access: "secret",
        values: [...analyticsKinds],
        default: "gtag",
      }),
      // Share of page views, 0 to 1, that send web vitals; 0.2 by default
      // (src/site/analytics.ts).
      WEB_VITALS_SAMPLE: envField.number({
        context: "server",
        access: "secret",
        optional: true,
        min: 0,
        max: 1,
      }),
      // Winter snow starts on for visitors who have not chosen. Off until the
      // first real snowfall in Madison; flip it with a site restart, no
      // rebuild (docs/DEPLOYMENT.md). A visitor's footer choice always wins.
      SNOWFALL_DEFAULT_ON: envField.boolean({
        context: "server",
        access: "secret",
        default: false,
      }),
      ADSENSE_CLIENT: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      ADSENSE_SEARCH_SLOT: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      // Signs the owner's cookie for internal feature flags and the /flags
      // link that sets it (src/site/flags/). A feature setting: required in
      // beta and production, so without it no internal flag can be on.
      MADGRADES_FLAG_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
        min: minFlagKeyLength,
      }),
      // The kill switch: flag names separated by commas, or *, forced off
      // until the next restart, no deploy needed (docs/DEPLOYMENT.md).
      MADGRADES_FLAGS_OFF: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      // Pre-renders the busiest pages after a data release or a restart, so
      // the first visitors find the API cache full (src/api/server/cache-warmup.ts).
      // Off for the timing and e2e runs, which need an empty or a steady cache.
      CACHE_WARMUP: envField.boolean({
        context: "server",
        access: "secret",
        default: true,
      }),
    },
  },
  devToolbar: { enabled: false },
  // Astro's prefetch is off: a link loads only when pressed, through
  // src/site/load-on-press.ts, never on hover or on screen, which would
  // download pages never opened (docs/PERFORMANCE.md, "Click to first paint").
  prefetch: false,
  // Inline per-route CSS under 16 KB to avoid extra render-blocking requests,
  // while keeping the large shared stylesheet (page-layout.css, ~40 KB) as an
  // external fingerprinted /_astro/*.css file cached across page views.
  build: { inlineStylesheets: "auto" },
  scopedStyleStrategy: "class",
  server: { port: 4321, host: true },
  // Off: behind the proxy Astro sees localhost as the request's origin and
  // refused every form. The middleware checks Origin against SITE_ORIGIN
  // instead (src/site/same-origin-post.ts).
  security: { checkOrigin: false },
  vite: {
    build: { assetsInlineLimit: 16384 },
  },
});
