// What the catalog says about who can still start a major, on its page.
export const majorStandingMessages = {
  sentence: /*i18n*/ {
    id: "majorStanding.sentence",
    message: "{note}.",
    comment:
      "Turns a short note into a bold sentence, like 'No new students after Summer 2026.'",
  },
  endingIn: /*i18n*/ {
    id: "majorStanding.endingIn",
    message: "The <0>course catalog</0> says this program ends in {term}.",
    comment:
      "After 'No new students after Summer 2026.' on a major's page; {term} is like 'Fall 2031'",
  },
  seeCatalog: /*i18n*/ {
    id: "majorStanding.seeCatalog",
    message: "See the <0>course catalog</0>.",
    comment:
      "After a bold sentence such as 'No new students after Summer 2027.' on a major's page",
  },
  instead: /*i18n*/ {
    id: "majorStanding.instead",
    message: "It points new students to {majors}.",
    comment:
      "On a closing major's page, after the sentence about the course catalog, which 'It' means; {majors} is a list of linked majors",
  },
  transferDetail: /*i18n*/ {
    id: "majorStanding.transferDetail",
    message:
      "The <0>course catalog</0> says that means at least 12 college credits. Returning UW-Madison students may also be considered.",
    comment: "On a major's page, after 'For transfer students.'",
  },
  nurseDetail: /*i18n*/ {
    id: "majorStanding.nurseDetail",
    message:
      "The <0>course catalog</0> says they already have an associate's degree or diploma in nursing.",
    comment: "On a nursing program's page, after 'For registered nurses.'",
  },
  unchecked: /*i18n*/ {
    id: "majorStanding.unchecked",
    message:
      "We haven't checked if this major still takes new students. See the <0>course catalog</0>.",
    comment:
      "On a major's page when nobody has read the newest catalog for closing notices yet",
  },
};
