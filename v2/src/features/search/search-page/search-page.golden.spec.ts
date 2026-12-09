import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "search-page",
  path: "/search?query=calculus",
  selector: ".search-page",
});
