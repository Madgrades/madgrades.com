import { defineGolden } from "../../../e2e/golden.ts";

// ESL 114 has only CR/N grades; filtered to an instructor, the chart
// compares the two series' non-letter grades side by side.
defineGolden({
  name: "grade-chart-non-letter-compare",
  path: "/courses/udbv?instructorId=0003467889",
  selector: "#grade-chart",
});
