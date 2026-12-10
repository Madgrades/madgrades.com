import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "course-page",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: ".course-page",
});

defineGolden({
  name: "course-page-filtered",
  path: "/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224",
  selector: ".course-page",
});

defineGolden({
  name: "course-page-baseline",
  path: "/courses/gxsj/introduction-to-algorithms?baseline=subject",
  selector: ".course-page",
});
