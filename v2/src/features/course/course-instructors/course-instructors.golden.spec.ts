import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "course-instructors",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: ".course-instructors",
});

defineGolden({
  name: "course-instructors-selected",
  path: "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
  selector: ".course-instructors",
});
