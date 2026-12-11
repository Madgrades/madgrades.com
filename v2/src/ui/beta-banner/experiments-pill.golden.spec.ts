import { test } from "@playwright/test";
import { defineGolden } from "../../../e2e/golden.ts";
import {
  ownerCookieName,
  signOwnerCookie,
} from "../../site/flags/flag-signing.ts";

// The rollout bar with the owner's demo flag on: "1 experiment on". Needs the
// hermetic run's flag key (e2e/flags.spec.ts).
defineGolden({
  name: "experiments-pill",
  path: "/courses/gxsj?rollout=1",
  selector: "[data-rollout-banner]",
  prepare: async (page) => {
    const key = process.env["MADGRADES_FLAG_KEY"];
    test.skip(key === undefined, "needs the hermetic run's MADGRADES_FLAG_KEY");
    await page.context().addCookies([
      {
        name: ownerCookieName,
        value: signOwnerCookie(key ?? "", {
          names: ["demo-flag"],
          expires: Math.floor(Date.now() / 1000) + 3600,
        }),
        url: page.url(),
      },
    ]);
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
  },
});
