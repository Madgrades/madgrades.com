import { defineGolden } from "../../../e2e/golden.ts";

// PSYCH 202's GPA by term. Its grades moved in one step, so it gets no
// trend line or caption (#717); no fixture course qualifies for one.
defineGolden({
  name: "gpa-trend",
  path: "/courses/ngri/introduction-to-psychology",
  selector: "#gpa-by-term",
});
