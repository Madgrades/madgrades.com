import type { Page } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// COMP SCI's students enrolled each term.
async function settle(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
}

defineGolden({
  name: "subject-enrollment",
  path: "/subjects/266/computer-sciences",
  selector: "[data-enrollment-history]",
  prepare: settle,
});

// A small subject's chart, with terms it offered no courses.
defineGolden({
  name: "subject-enrollment-gaps",
  path: "/subjects/185",
  selector: "[data-enrollment-history]",
  projects: ["phone"],
  prepare: settle,
});
