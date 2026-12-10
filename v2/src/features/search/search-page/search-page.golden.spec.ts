import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "search-page",
  path: "/search?query=calculus",
  selector: ".search-page",
});

defineGolden({
  name: "search-page-browse",
  path: "/search",
  selector: ".search-page",
});

defineGolden({
  name: "search-page-instructor-match",
  path: "/search?query=renault",
  selector: ".search-page",
});
