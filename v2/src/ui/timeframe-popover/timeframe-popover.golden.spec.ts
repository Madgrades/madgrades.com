import { defineGolden } from "../../../e2e/golden.ts";

const openPopover = async (page: import("@playwright/test").Page) => {
  await page
    .locator("header.course-heading details[data-timeframe-popover] summary")
    .click();
};

defineGolden({
  name: "timeframe-popover",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector:
    "header.course-heading details[data-timeframe-popover] .popover-panel",
  prepare: openPopover,
});

defineGolden({
  name: "timeframe-popover-unavailable",
  path: "/courses/yvcq",
  selector:
    "header.course-heading details[data-timeframe-popover] .popover-panel",
  prepare: openPopover,
});
