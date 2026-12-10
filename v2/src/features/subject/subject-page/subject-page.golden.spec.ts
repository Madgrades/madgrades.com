import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "subject-page",
  path: "/subjects/266/computer-sciences",
  selector: ".subject-page",
});

defineGolden({
  name: "subject-page-filtered",
  path: "/subjects/266/computer-sciences?levels=200&term=1272",
  selector: ".subject-page",
});

defineGolden({
  name: "subject-page-baseline",
  path: "/subjects/266/computer-sciences?baseline=5y",
  selector: ".subject-page",
});
