import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "term-detail-graded",
  path: "/terms/spring-2026",
  selector: ".term-detail",
});

defineGolden({
  name: "term-detail-upcoming",
  path: "/terms/fall-2026",
  selector: ".term-detail",
});

defineGolden({
  name: "term-detail-summer",
  path: "/terms/summer-2020",
  selector: ".term-detail",
});
