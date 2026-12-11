import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "labs-page",
  path: "/labs",
  selector: "[data-labs-page]",
});
