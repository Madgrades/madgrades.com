import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "subject-page",
  path: "/subjects/266/computer-sciences",
  selector: ".subject-page",
});

defineGolden({
  name: "subject-page-filtered",
  path: "/subjects/266/computer-sciences?levels=200&term=1272",
  selector: ".subject-page",
});

defineGolden({
  name: "subject-page-baseline",
  path: "/subjects/266/computer-sciences?baseline=5y",
  selector: ".subject-page",
});

// MATH has 3 courses not taught since 2023 in the fixture, folded below
// the list; this opens them (#780).
defineGolden({
  name: "subject-page-older-courses",
  path: "/subjects/600",
  selector: "#courses",
  prepare: async (page) => {
    await page.locator("#older-courses summary").click();
  },
});

// ANTHRO's only course last ran in 2004: listed as usual, with a note.
defineGolden({
  name: "subject-page-all-older",
  path: "/subjects/156",
  selector: "#courses",
});

defineGolden({
  name: "subject-page-older-courses-zh",
  path: "/subjects/600",
  selector: "#courses",
  locale: "zh-CN",
  projects: ["phone"],
  prepare: async (page) => {
    await page.locator("#older-courses summary").click();
  },
});
