// @ts-check
import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import jsxA11y from "eslint-plugin-jsx-a11y";
import lingui from "eslint-plugin-lingui";
import reactHooks from "eslint-plugin-react-hooks";
import storybook from "eslint-plugin-storybook";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Layers import downward only: pages -> features -> islands and ui ->
 * site -> api -> i18n -> domain. Each entry lists what a layer may not import.
 * `ui/primitives` is the framework-free part of ui (icon shapes, the overlay
 * controller) that islands may import too, so an island never copies a
 * shared mechanism; it imports nothing else from ui, nor anything an island
 * may not.
 */
const layers = [
  {
    files: ["src/domain/**"],
    banned: [
      "**/api/**",
      "**/features/**",
      "**/ui/**",
      "**/islands/**",
      "**/site/**",
      "**/pages/**",
      "**/i18n/**",
    ],
  },
  {
    files: ["src/i18n/**"],
    banned: [
      "**/api/**",
      "**/features/**",
      "**/ui/**",
      "**/islands/**",
      "**/site/**",
      "**/pages/**",
    ],
  },
  {
    files: ["src/api/**"],
    banned: [
      "**/features/**",
      "**/ui/**",
      "**/islands/**",
      "**/site/**",
      "**/pages/**",
    ],
  },
  {
    files: ["src/islands/**"],
    banned: [
      "**/features/**",
      "**/ui/*",
      "!**/ui/primitives",
      "**/site/**",
      "**/pages/**",
      "**/api/server/**",
    ],
  },
  { files: ["src/ui/**"], banned: ["**/features/**", "**/pages/**"] },
  {
    files: ["src/ui/primitives/**"],
    banned: [
      "**/features/**",
      "**/pages/**",
      "**/islands/**",
      "**/site/**",
      "**/api/server/**",
    ],
    // Out of primitives into another ui folder, such as ../../icon/.
    bannedRegex: "^\\.\\./\\.\\./(?!\\.\\./)",
  },
  { files: ["src/features/**"], banned: ["**/pages/**"] },
];

export default defineConfig(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "src/gen/**",
      "src/i18n/locales/**",
      ".astro/**",
      "storybook-static/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: { allowDefaultProject: ["eslint.config.js"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.object.name='history'][callee.property.name='pushState']",
          message:
            "Navigation goes through links and forms; pages are server-rendered.",
        },
        {
          selector: "CallExpression[callee.property.name='toJson']",
          message: "Binary protos only on the wire.",
        },
        {
          selector: "CallExpression[callee.name='toJson']",
          message: "Binary protos only on the wire.",
        },
      ],
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    ignores: ["src/api/**", "src/site/uptime.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Calls go through the API client in src/api.",
        },
      ],
    },
  },
  ...layers.map((layer) => ({
    files: layer.files,
    ignores: ["**/*.golden.spec.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: layer.banned,
              message: "Imports point down the layers only (eslint.config.js).",
            },
            ...(layer.bannedRegex === undefined
              ? []
              : [
                  {
                    regex: layer.bannedRegex,
                    message:
                      "ui/primitives imports only domain, i18n, browser api and itself (eslint.config.js).",
                  },
                ]),
          ],
        },
      ],
    },
  })),
  {
    files: ["src/islands/**/*.tsx"],
    ...reactHooks.configs.flat["recommended-latest"],
  },
  {
    files: ["src/islands/**/*.tsx"],
    ...jsxA11y.flatConfigs.recommended,
  },
  {
    files: ["src/islands/**/*.tsx"],
    ignores: ["**/*.stories.tsx", "**/*.test.tsx"],
    plugins: { lingui },
    rules: {
      "lingui/no-unlocalized-strings": [
        "error",
        {
          ignore: [
            "^[^a-zA-Z]*$",
            "^(Arrow(Up|Down)|Enter|Escape|Backspace|form|select)$",
            "^\\(prefers-reduced-motion: reduce\\)$",
            "^\\{(name|level|courses)\\}$",
            "^[/-]",
          ],
          ignoreNames: [
            {
              regex: {
                pattern:
                  "className|kind|name|role|type|autoComplete|id|key|variant|method|action|aria-autocomplete|block|search_target",
              },
            },
          ],
          ignoreFunctions: [
            "Error",
            "setTimeout",
            "*.addEventListener",
            "*.removeEventListener",
          ],
        },
      ],
    },
  },
  ...astro.configs["flat/recommended"],
  {
    files: ["**/*.astro"],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: [".astro"],
        projectService: true,
      },
    },
  },
  {
    files: ["**/*.astro/*.js", "*.astro/*.js", "**/*.astro/*.ts"],
    ...tseslint.configs.disableTypeChecked,
  },
  ...storybook.configs["flat/recommended"],
  { files: ["eslint.config.js"], ...tseslint.configs.disableTypeChecked },
  {
    files: [
      "*.config.ts",
      "*.config.js",
      "e2e/**",
      "scripts/**",
      ".storybook/**",
      "vitest.setup.ts",
      "src/**/*.golden.spec.ts",
    ],
    rules: { "no-restricted-globals": "off" },
  },
);
