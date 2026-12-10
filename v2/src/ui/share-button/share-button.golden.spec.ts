import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "share-drawer",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: "[data-share-drawer]",
  prepare: async (page) => {
    const trigger = page.locator("[data-share-trigger]");
    await trigger.evaluate((el) => {
      el.setAttribute(
        "data-share-url",
        "https://madgrades.com/courses/gxsj/introduction-to-algorithms",
      );
    });
    await trigger.click();
    await page.locator("[data-share-qr] svg").waitFor({ state: "visible" });
  },
});
