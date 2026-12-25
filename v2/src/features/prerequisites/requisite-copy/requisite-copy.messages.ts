// The words for a course's requisites in both directions, in the Guide's
// own terms: the Guide labels them "Requisites:" and names no reverse, so
// that direction is said literally ("lists COMP SCI 540 as a requisite").
export const requisiteCopyMessages = {
  wordingSource: /*i18n*/ {
    id: "requisites.wordingSource",
    message: "Exact words from the {year} course catalog",
    comment:
      "Small line under the catalog's own requisites text, which is always in English",
  },
  noneWord: /*i18n*/ {
    id: "requisites.noneWord",
    message: "None",
    comment:
      "In place of the catalog's own words when it prints only 'None' as a course's requisites, such as 'Requisites: None' on a course card",
  },
  concurrentGloss: /*i18n*/ {
    id: "requisites.concurrentGloss",
    message: "Concurrent enrollment means taking it in the same semester.",
    comment:
      "Shown under the catalog's requisites text only when it says 'concurrent enrollment'",
  },
  atSameTime: /*i18n*/ {
    id: "requisites.atSameTime",
    message: "{name} at the same time",
    comment:
      "A course that must be taken in the same semester, inside a list, such as 'JOURN 202 at the same time'",
  },
  others: /*i18n*/ {
    id: "requisites.others",
    message: "{count, plural, one {# other} other {# others}}",
    comment:
      "Last item of a list of course options, standing for the ones not named, such as 'MATH 320, 340, 341, or 3 others'",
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
  requiredFor: /*i18n*/ {
    id: "requisites.requiredForRead",
    message:
      "{count, plural, one {We found # course in {subjects, plural, one {# subject} other {# subjects}} that lists {code} as a requisite.} other {We found # courses in {subjects, plural, one {# subject} other {# subjects}} that list {code} as a requisite.}} Some requisites couldn't be read and may name it too.",
    comment:
      "How many courses name this one in their requisites, and in how many subjects, such as 'We found 23 courses in 6 subjects that list COMP SCI 540 as a requisite.' The second sentence: we couldn't read the requisites of a few courses, so the count may leave some out",
  },
  requiredForNone: /*i18n*/ {
    id: "requisites.requiredForNoneRead",
    message:
      "We found no course that lists {code} as a requisite. Some requisites couldn't be read and may name it too.",
    comment: "As requisites.requiredForRead, when we found none",
  },
  citation: /*i18n*/ {
    id: "requisites.citation",
    message: "This course's requisites: {year} course catalog, page {page}",
    comment:
      "Source link to the Guide's PDF at the page with this course, such as 'This course's requisites: 2026-27 course catalog, page 834': what the link shows, then the source",
  },
  citationNoPage: /*i18n*/ {
    id: "requisites.citationNoPage",
    message: "This course's requisites: {year} course catalog",
    comment: "Source link to the Guide's PDF when its page is unknown",
  },
};
