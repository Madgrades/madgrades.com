import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "rollout-banner",
  path: "/courses/gxsj?rollout=1",
  selector: "[data-rollout-banner]",
});
