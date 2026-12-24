export const courseRequisitesMessages = {
  heading: /*i18n*/ {
    id: "courseRequisites.heading",
    message: "Requisites",
    comment:
      "Heading of the section below the grade chart on a course page: the Guide's own label for what a course needs first",
  },
  notInGuide: /*i18n*/ {
    id: "courseRequisites.notInGuide",
    message:
      "UW-Madison's newest course catalog (the Guide) doesn't list this course, so we don't know its requisites.",
    comment:
      "On a course page's Requisites section when the course was offered recently but the newest Guide doesn't print it",
  },
  listedBy: /*i18n*/ {
    id: "courseRequisites.listedByFound",
    message:
      "{count, plural, one {We found # course that lists {code} as a requisite.} other {We found # courses that list {code} as a requisite.}}",
    comment:
      "How many courses name this one in their requisites, such as 'We found 23 courses that list COMP SCI 540 as a requisite.'",
  },
  openPage: /*i18n*/ {
    id: "courseRequisites.openPage",
    message: "Open the requisites page",
    comment:
      "Link from the course page's Requisites section to the course's full requisites page",
  },
};
