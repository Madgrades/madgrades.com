import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "source-attribution",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: ".main > .chart-card:first-of-type .source-attribution",
});
