import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "subject-page",
  path: "/subjects/266",
  selector: ".subject-page",
});

defineGolden({
  name: "subject-page-filtered",
  path: "/subjects/266?levels=200&term=1272",
  selector: ".subject-page",
});
