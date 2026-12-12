import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "instructors-page",
  path: "/instructors",
  selector: ".instructors-directory",
});

defineGolden({
  name: "instructors-page-typed",
  path: "/instructors?query=marc",
  selector: ".instructors-directory",
  projects: ["phone"],
});

defineGolden({
  name: "instructors-page-recent",
  path: "/instructors?sort=recent",
  selector: ".instructors-directory",
  projects: ["phone"],
});
