import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "sources-calculation",
  path: "/courses/gxsj/introduction-to-algorithms#sources",
  selector: "#sources",
});

defineGolden({
  name: "sources-calculation-filtered",
  path: "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085#sources",
  selector: "#sources",
});
