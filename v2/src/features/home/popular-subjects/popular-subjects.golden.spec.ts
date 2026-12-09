import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "popular-subjects",
  path: "/",
  selector: ".popular-subjects",
});
