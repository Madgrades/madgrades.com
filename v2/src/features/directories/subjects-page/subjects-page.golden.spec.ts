import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "subjects-page",
  path: "/subjects",
  selector: ".subjects-directory",
});

defineGolden({
  name: "subjects-page-by-courses",
  path: "/subjects?sort=courses",
  selector: ".subjects-directory",
});
