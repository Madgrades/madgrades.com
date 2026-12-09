import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "instructors-page",
  path: "/instructors",
  selector: ".instructors-directory",
});
