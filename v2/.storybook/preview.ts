import type { Preview } from "@storybook/preact-vite";

// Stories render in light and dark, switched from the toolbar, through the
// same data-theme attribute the site sets before first paint.
const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Color scheme",
      toolbar: { icon: "mirror", items: ["light", "dark"], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "light" },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.theme = String(
        context.globals.theme ?? "light",
      );
      return Story();
    },
  ],
};

export default preview;
