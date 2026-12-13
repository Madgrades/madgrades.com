import { defineGolden } from "../../../e2e/golden.ts";
import {
  flagRegistry,
  type FlagDefinition,
} from "../../site/flags/flag-registry.ts";

defineGolden({
  name: "site-footer",
  path: "/about",
  selector: "footer.site-footer",
});

defineGolden({
  name: "site-footer-high-contrast",
  path: "/",
  selector: "footer.site-footer",
  prepare: async (page) => {
    await page.evaluate(() => {
      document.documentElement.dataset.contrast = "more";
    });
  },
});

// Labs flags on: the Labs link counts them. The mg_labs cookie needs no key,
// unlike the owner's.
const labsNames = (flagRegistry as readonly FlagDefinition[])
  .filter((flag) => flag.stage.kind === "labs")
  .map((flag) => flag.name)
  .slice(0, 2);

defineGolden({
  name: "site-footer-labs",
  path: "/about",
  selector: "footer.site-footer",
  prepare: async (page) => {
    // Without a Labs flag this would quietly shoot a plain footer.
    if (labsNames.length === 0) {
      throw new Error("No Labs flag in the registry: retarget this golden");
    }
    await page
      .context()
      .addCookies([
        { name: "mg_labs", value: labsNames.join("_"), url: page.url() },
      ]);
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
  },
});
