/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// Unit tests beside the code, run through Astro's Vite config so .astro
// components render with the Container API and astro:env resolves.
export default getViteConfig({
  test: {
    globals: true,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    env: {
      API_URL: "http://localhost:1",
      SITE_KEY: "test",
      SITE_ORIGIN: "http://localhost:4321",
    },
    coverage: { provider: "v8", include: ["src/**/*.{ts,tsx,astro}"], exclude: ["src/gen/**"] },
  },
});
