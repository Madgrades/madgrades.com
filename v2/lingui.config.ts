import { defineConfig } from "@lingui/cli";
import { formatter } from "@lingui/format-po";

// One catalog for the whole site. Messages are descriptors with explicit ids
// in `*.messages.ts` files, marked `/*i18n*/` for the extractor, so .astro
// files and React islands share them without a compile-time macro.
export default defineConfig({
  sourceLocale: "en",
  locales: ["en", "es", "zh-CN", "pseudo"],
  pseudoLocale: "pseudo",
  fallbackLocales: { default: "en" },
  catalogs: [
    {
      path: "<rootDir>/src/i18n/locales/{locale}/messages",
      include: ["<rootDir>/src"],
      exclude: ["**/node_modules/**", "<rootDir>/src/gen/**"],
    },
  ],
  format: formatter({ lineNumbers: false }),
});
