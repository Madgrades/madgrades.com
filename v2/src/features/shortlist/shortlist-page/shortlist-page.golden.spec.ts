import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "shortlist-page",
  path: "/shortlist?courses=gxsj,gmup,kxsx",
  selector: ".shortlist-page",
});
