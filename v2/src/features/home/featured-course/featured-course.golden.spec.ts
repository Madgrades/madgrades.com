import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "featured-course",
  path: "/",
  selector: ".featured-course",
});
