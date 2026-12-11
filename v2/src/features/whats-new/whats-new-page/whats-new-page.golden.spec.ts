import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "whats-new-page",
  path: "/whats-new",
  selector: ".whats-new-page",
  // The screenshots load lazily; load and decode them all so the shot never
  // catches one half drawn.
  prepare: async (page) => {
    await page.evaluate(async () => {
      const images = [
        ...document.querySelectorAll<HTMLImageElement>(".whats-new-page img"),
      ];
      for (const image of images) {
        image.loading = "eager";
      }
      await Promise.all(images.map((image) => image.decode()));
    });
  },
});
