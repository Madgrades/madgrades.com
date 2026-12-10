import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "beta-banner",
  path: "/courses/gxsj?beta=1",
  selector: "[data-beta-banner]",
});
