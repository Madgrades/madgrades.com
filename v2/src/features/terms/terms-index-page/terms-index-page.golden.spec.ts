import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "terms-index-page",
  path: "/terms",
  selector: ".terms-index",
});
