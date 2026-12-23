import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "terms-of-use-page",
  path: "/terms-of-use",
  selector: ".policy-page",
});
