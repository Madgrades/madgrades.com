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
      "We couldn't find this course in UW-Madison's newest course catalog (the Guide), so we can't show its requisites.",
    comment:
      "On a course page's Requisites section when the course was offered recently but we found no listing for it in the newest Guide, which may print it under a new subject",
  },
  listedBy: /*i18n*/ {
    id: "courseRequisites.listedByRead",
    message:
      "{count, plural, one {We found # course that lists {code} as a requisite.} other {We found # courses that list {code} as a requisite.}} Some requisites couldn't be read and may name it too.",
    comment:
      "How many courses name this one in their requisites, such as 'We found 23 courses that list COMP SCI 540 as a requisite.', then that we couldn't read the requisites of a few courses, so the count may leave some out",
  },
  openPage: /*i18n*/ {
    id: "courseRequisites.openPage",
    message: "Open the requisites page",
    comment:
      "Link from the course page's Requisites section to the course's full requisites page",
  },
};
