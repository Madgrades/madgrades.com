// The /healthz route. Its logic lives in src/site, because Astro bundles
// every file here as a route (docs/DECISIONS.md).
export { GET } from "../site/health-endpoint.ts";
