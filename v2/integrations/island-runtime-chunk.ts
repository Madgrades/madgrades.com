import type { AstroIntegration } from "astro";

/**
 * The browser modules every island loads (Preact, its hooks and JSX
 * runtime, the suggestions client, the ui primitives islands share with
 * server components, such as the overlay controller, the components
 * islands share, such as the close button and icon, and the number
 * formats) and Vite's preload helper, which the page layout's script
 * imports on every page. Stylesheets stay
 * out: one in this chunk would be one more file on every page, while an
 * island's own CSS is written into the page.
 */
const runtime =
  /^(?!.*\.css(?:\?|$)).*(?:\/node_modules\/preact\/|\/src\/api\/browser\/|\/src\/domain\/|\/src\/ui\/primitives\/|\/src\/islands\/close-button\/|\/src\/islands\/icon\/|\/src\/i18n\/(?:format|fill-template)\.ts|vite\/preload-helper)/;

/**
 * Puts the code every island shares into one chunk. Rolldown otherwise
 * splits it into Preact, hooks, the JSX runtime, the suggestions client and
 * the preload helper, five requests of 0.3 to 4.6 KB that a phone on a slow
 * network fetches as a second round after the island's own file. As the
 * layout's script (in the head of every page) imports the helper, the
 * browser fetches the chunk right after the HTML, so an island that
 * hydrates later needs only its own file (madgrades.com#233).
 */
export function islandRuntimeChunk(): AstroIntegration {
  return {
    name: "madgrades:island-runtime-chunk",
    hooks: {
      "astro:config:setup": ({ updateConfig }) => {
        updateConfig({
          vite: {
            plugins: [
              {
                name: "madgrades:island-runtime-chunk",
                apply: "build",
                configEnvironment: (environment) =>
                  environment === "client"
                    ? {
                        build: {
                          rolldownOptions: {
                            output: {
                              codeSplitting: {
                                groups: [
                                  { name: "island-runtime", test: runtime },
                                ],
                              },
                            },
                          },
                        },
                      }
                    : undefined,
              },
            ],
          },
        });
      },
    },
  };
}
