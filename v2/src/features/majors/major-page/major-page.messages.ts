// Copy on a major's page, for a first-year student reading it on a phone.
export const majorPageMessages = {
  pageTitle: /*i18n*/ {
    id: "majorPage.pageTitle",
    message: "{major}: required courses",
    comment:
      "Browser tab title of a major's page; {major} is like 'Computer Sciences, BS'",
  },
  description: /*i18n*/ {
    id: "majorPage.description",
    message:
      "The courses {major} asks for at UW-Madison, with each course's grades and one order to take them in.",
    comment: "Search engine description of a major's page",
  },
  subtitle: /*i18n*/ {
    id: "majorPage.subtitle",
    message: "From UW-Madison's {year} course catalog (the Guide)",
    comment: "Line under a major's name; {year} is like '2026-27'",
  },
  noticeLead: /*i18n*/ {
    id: "majorPage.noticeLead",
    message: "Not official, and may be wrong or out of date.",
    comment: "Bold first sentence of the warning on a major's page",
  },
  noticeBody: /*i18n*/ {
    id: "majorPage.noticeBody",
    message:
      "Madgrades interprets the catalog automatically and can make mistakes. Check the official <0>catalog</0> and your <1>Degree Audit (DARS)</1>, the Registrar's check of what your degree still needs, and confirm with your <2>academic advisor</2>.",
    comment:
      "Warning on a major's page; <0> links to the Guide's page for the major, <1> to the Registrar's DARS page, <2> to UW's find-an-advisor page",
  },
  orderHeading: /*i18n*/ {
    id: "majorPage.orderHeading",
    message: "A possible order that meets the requisites",
    comment:
      "Heading of the section that lays a major's core courses out in steps",
  },
  orderSubtitle: /*i18n*/ {
    id: "majorPage.orderSubtitle",
    message:
      "One possible order, not a plan: each course comes after the ones on this page it needs first.",
    comment: "Line under the order heading on a major's page",
  },
  step: /*i18n*/ {
    id: "majorPage.step",
    message: "Step {number}",
    comment: "Heading of one column of the order on a major's page",
  },
  requirementsHeading: /*i18n*/ {
    id: "majorPage.requirementsHeading",
    message: "Required courses",
    comment: "Heading of the list of a major's requirements",
  },
  ruleAll: /*i18n*/ {
    id: "majorPage.ruleAll",
    message: "Take all of these",
    comment: "Says a requirement group needs every course in it",
  },
  ruleCourses: /*i18n*/ {
    id: "majorPage.ruleCourses",
    message: "{count, plural, one {Pick one} other {Pick #}}",
    comment: "Says how many of a requirement group's courses are needed",
  },
  ruleCredits: /*i18n*/ {
    id: "majorPage.ruleCredits",
    message: "Take at least {count} credits from these",
    comment:
      "Says a requirement group needs this many credits from its courses",
  },
  ruleUnstated: /*i18n*/ {
    id: "majorPage.ruleUnstated",
    message: "We couldn't tell how many of these you need. Check the catalog.",
    comment:
      "Shown on a requirement group when the Guide's wording didn't say how many are needed",
  },
  unstatedHelp: /*i18n*/ {
    id: "majorPage.unstatedHelp",
    message:
      "The catalog's words for this list didn't say how many of its courses you need, so we don't show it as required or put it in the order.",
    comment:
      "Help tip beside 'We couldn't tell how many of these you need' on a requirement group",
  },
  oneOfThese: /*i18n*/ {
    id: "majorPage.oneOfThese",
    message: "One of these",
    comment:
      "Small label over a box of courses where any one meets the line, as on the requisites page",
  },
  allOfThese: /*i18n*/ {
    id: "majorPage.allOfThese",
    message: "All of these",
    comment:
      "Small label over a box of courses taken together, such as MATH 211 and MATH 213",
  },
  ruleAllLines: /*i18n*/ {
    id: "majorPage.ruleAllLines",
    message: "{count, plural, =2 {Take both} other {Take all #}}",
    comment:
      "Says every line of a requirement group is needed, when some lines are a choice shown as a 'One of these' box",
  },
  range: /*i18n*/ {
    id: "majorPage.range",
    message: "Any {subject} course numbered {first} to {last}",
    comment:
      "A range of courses a requirement allows, like 'Any COMP SCI course numbered 400 to 679'",
  },
  rangeAbove: /*i18n*/ {
    id: "majorPage.rangeAbove",
    message: "Any {subject} course numbered {first} or above",
    comment: "A range of courses with no upper end a requirement allows",
  },
  notOnMadgrades: /*i18n*/ {
    id: "majorPage.notOnMadgrades",
    message: "No grades on Madgrades",
    comment: "On a course a requirement names that has no grade reports",
  },
  showMore: /*i18n*/ {
    id: "majorPage.showMore",
    message: "Show {count} more",
    comment: "Opens the rest of a long requirement group",
  },
  showCourses: /*i18n*/ {
    id: "majorPage.showCourses",
    message: "{count, plural, one {Show # course} other {Show # courses}}",
    comment:
      "Opens the courses of a requirement group whose rule we couldn't read; they start folded",
  },
  allMajors: /*i18n*/ {
    id: "majorPage.allMajors",
    message: "All majors",
    comment: "Link from a major's page to the list of majors",
  },
  noRequirements: /*i18n*/ {
    id: "majorPage.noRequirements",
    message:
      "We couldn't read this major's requirements from the catalog. <0>See its catalog page.</0>",
    comment:
      "Shown in place of the required courses when none could be read; the tag links to the major's page in the Guide",
  },
};
