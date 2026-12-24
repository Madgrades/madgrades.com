// The words for a course's requisites in both directions, in the Guide's
// own terms: the Guide labels them "Requisites:" and names no reverse, so
// that direction is said literally ("lists COMP SCI 540 as a requisite").
export const requisiteCopyMessages = {
  summary: /*i18n*/ {
    id: "requisites.summary",
    message: "Requisites: {requisites}.",
    comment:
      "A course's requisites as one sentence, in the Guide's style, such as 'Requisites: one of COMP SCI 300 or 320, and one of MATH 320, 340 or 341.'",
  },
  listLead: /*i18n*/ {
    id: "requisites.listLeadNeed",
    message: "You need all of these:",
    comment:
      "Above a short bulleted list of a course's requisites, used instead of one sentence when they mix 'all of' and 'one of'",
  },
  otherWays: /*i18n*/ {
    id: "requisites.otherWays",
    message: "Or instead: {ways}.",
    comment:
      "After the requisites sentence: other ways the Guide accepts, such as 'Or instead: graduate/professional standing.'",
  },
  otherWaysCount: /*i18n*/ {
    id: "requisites.otherWaysAlso",
    message:
      "{count, plural, one {There's also # other way to meet them, shown below.} other {There are also # other ways to meet them, shown below.}}",
    comment:
      "After the requisites sentence, when the other ways the Guide accepts are too long to spell out",
  },
  oneOf: /*i18n*/ {
    id: "requisites.oneOf",
    message: "one of {options}",
    comment:
      "One clause of the requisites sentence, as the Guide words a choice, such as 'one of COMP SCI 300 or 320'",
  },
  others: /*i18n*/ {
    id: "requisites.others",
    message: "{count, plural, one {# other} other {# others}}",
    comment:
      "Last item of a list of course options, standing for the ones not named, such as 'MATH 320, 340, 341, or 3 others'",
  },
  oneSubjectCourseOf: /*i18n*/ {
    id: "requisites.oneSubjectCourseOf",
    message: "one {subject} course ({options})",
    comment:
      "Part of a requisites sentence: one course in a subject, with the first few options, such as 'one MATH course (MATH 320, 340, 341, or 3 others)'",
  },
  ways: /*i18n*/ {
    id: "requisites.waysOptions",
    message: "{count, plural, other {one of # options, shown below}}",
    comment:
      "A clause of the requisites sentence for a choice between sets of courses, shown in full below it",
  },
  groupOneOf: /*i18n*/ {
    id: "requisites.groupOneOf",
    message: "One of: {options}",
    comment:
      "A row standing for a group of options inside a requisites box, that opens to them, such as 'One of: MATH 211, 221 or 217'",
  },
  groupAllOf: /*i18n*/ {
    id: "requisites.groupAllOf",
    message: "All of: {items}",
    comment:
      "A row standing for a group of requisites that are all needed, inside a box, such as 'All of: ECON 101 and 102'",
  },
  groupSets: /*i18n*/ {
    id: "requisites.groupOptions",
    message: "{count, plural, other {One of # options}}",
    comment:
      "A row standing for a choice between sets of courses, inside a box",
  },
  groupAll: /*i18n*/ {
    id: "requisites.groupAll",
    message: "{count, plural, other {All # of these}}",
    comment:
      "A row standing for several requisites that are all needed, inside a box",
  },
  none: /*i18n*/ {
    id: "requisites.none",
    message: "Requisites: none.",
    comment: "The requisites sentence when the Guide lists no requisites",
  },
  requiredFor: /*i18n*/ {
    id: "requisites.requiredForCount",
    message:
      "{count, plural, one {# course in {subjects, plural, one {# subject} other {# subjects}} lists {code} as a requisite.} other {# courses in {subjects, plural, one {# subject} other {# subjects}} list {code} as a requisite.}}",
    comment:
      "How many courses name this one in their requisites, and in how many subjects, such as '23 courses in 6 subjects list COMP SCI 540 as a requisite.'",
  },
  requiredForNoneNoYear: /*i18n*/ {
    id: "requisites.requiredForNoneCatalog",
    message:
      "No course in UW-Madison's course catalog lists {code} as a requisite.",
    comment:
      "Said when no course lists this one as a requisite and the Guide edition isn't known",
  },
  requiredForNone: /*i18n*/ {
    id: "requisites.requiredForNone",
    message: "No course in the {year} catalog lists {code} as a requisite.",
  },
};
