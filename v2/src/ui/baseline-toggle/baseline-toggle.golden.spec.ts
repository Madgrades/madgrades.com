import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "baseline-toggle",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: ".main > .chart-card:first-of-type .baseline-toggle",
});

defineGolden({
  name: "baseline-toggle-active",
  path: "/courses/gxsj/introduction-to-algorithms?baseline=subject",
  selector: ".main > .chart-card:first-of-type .baseline-toggle",
});
