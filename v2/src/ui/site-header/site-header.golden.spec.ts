import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "site-header",
  path: "/search?query=calculus",
  selector: "header.site-header",
});
