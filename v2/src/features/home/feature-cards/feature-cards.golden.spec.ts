import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "feature-cards",
  path: "/",
  selector: ".utility-strip",
});
