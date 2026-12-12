import type { Page } from "@playwright/test";
import { defineGolden } from "../../../e2e/golden.ts";
import {
  flagRegistry,
  type FlagDefinition,
} from "../../site/flags/flag-registry.ts";

// One Labs flag on, so the header shows "Labs 1". The mg_labs cookie needs
// no key, unlike the owner's.
const firstLabs = (flagRegistry as readonly FlagDefinition[]).find(
  (flag) => flag.stage.kind === "labs",
);

async function turnOnLabs(page: Page): Promise<void> {
  // Without a Labs flag this would quietly shoot a flags-off header.
  if (firstLabs === undefined) {
    throw new Error("No Labs flag in the registry: retarget this golden");
  }
  await page
    .context()
    .addCookies([{ name: "mg_labs", value: firstLabs.name, url: page.url() }]);
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

defineGolden({
  name: "labs-pill",
  path: "/courses/gxsj",
  selector: "header.site-header",
  prepare: turnOnLabs,
});

defineGolden({
  name: "labs-pill-search",
  path: "/search?query=calculus",
  selector: "header.site-header",
  prepare: turnOnLabs,
});
