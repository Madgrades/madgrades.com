import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "course-comparison",
  path: "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  selector: ".course-comparison",
});
