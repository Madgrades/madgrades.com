/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// astro:env checks the server's variables when a module that reads them is
// loaded, before Vitest's own `env` applies, so tests set them here.
const testEnv = {
  API_URL: "http://localhost:1",
  SITE_KEY: "test",
  SITE_ORIGIN: "http://localhost:4321",
  // vitest.setup.ts unmounts inside act instead; see the comment there.
  PTL_SKIP_AUTO_CLEANUP: "true",
};
for (const [key, value] of Object.entries(testEnv)) {
  process.env[key] ??= value;
}

// Unit tests beside the code, run through Astro's Vite config so .astro
// components render with the Container API and astro:env resolves.
export default getViteConfig({
  test: {
    globals: true,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "scripts/**/*.test.ts"],
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    env: testEnv,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx,astro}"],
      exclude: ["src/gen/**"],
    },
  },
});
