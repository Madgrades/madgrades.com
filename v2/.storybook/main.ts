import type { StorybookConfig } from "@storybook/preact-vite";

// Stories exist only for islands; server-rendered components are tested
// with the Astro Container API and page screenshots (docs/TESTING.md).
const config: StorybookConfig = {
  stories: ["../src/islands/**/*.stories.tsx"],
  framework: { name: "@storybook/preact-vite", options: {} },
  core: { disableTelemetry: true },
};

export default config;
