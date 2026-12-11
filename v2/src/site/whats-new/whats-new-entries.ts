import type { WhatsNewEntry } from "./whats-new-entry.ts";

/**
 * The What's new changelog, newest first. Adding an entry is one object at
 * the top of this list (then `npm run messages` for its copy); a semester's
 * new grades are just `{ kind: "grades", id, date, term }`.
 */
export const whatsNewEntries: readonly WhatsNewEntry[] = [
  {
    kind: "launch",
    id: "new-madgrades",
    date: "2026-12-10",
    title: /*i18n*/ {
      id: "whatsNew.launch.title",
      message: "Meet the new Madgrades",
    },
    summary: /*i18n*/ {
      id: "whatsNew.launch.summary",
      message:
        "Same grades and the same links you know, rebuilt to be faster and easier to read on your phone.",
    },
    // The first four open the beta welcome. The ids keep links to the
    // entries these used to be working.
    highlights: [
      {
        id: "gpa-math",
        title: /*i18n*/ {
          id: "whatsNew.launch.sources.title",
          message: "Every grade shows its sources",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.sources.body",
          message:
            "Tap the † for the GPA math, open the exact page of the registrar's PDF, download the CSV, or report a data issue.",
        },
        href: "/courses/gxsj#sources",
        shot: {
          name: "sources",
          alt: /*i18n*/ {
            id: "whatsNew.launch.sources.alt",
            comment: "Description of a screenshot.",
            message:
              "The Sources and calculation panel of COMP SCI 577: the weighted GPA formula, then each semester's registrar grade report page with its CSV and a report button.",
          },
        },
      },
      {
        id: "cite-and-print",
        title: /*i18n*/ {
          id: "whatsNew.launch.cite.title",
          message: "Cite or print any page",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.cite.body",
          message:
            "Share has an APA or BibTeX citation ready to copy, and pages print cleanly on plain paper.",
        },
        href: "/courses/gxsj",
        shot: {
          name: "cite",
          alt: /*i18n*/ {
            id: "whatsNew.launch.cite.alt",
            comment: "Description of a screenshot.",
            message:
              "The Share sheet for COMP SCI 577 with a QR code, a Copy link button and Cite this page open on an APA citation.",
          },
        },
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.phone.title",
          message: "Made for your phone",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.phone.body",
          message:
            "The grade chart comes first, and filters fold into one sheet.",
        },
        shot: {
          name: "phone",
          alt: /*i18n*/ {
            id: "whatsNew.launch.phone.alt",
            comment: "Description of a screenshot.",
            message:
              "COMP SCI 577 on a phone: the course name, its average GPA, the semester and instructor filters, and the grade chart.",
          },
        },
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.shortlist.title",
          message: "Save a shortlist",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.shortlist.body",
          message:
            "Keep the courses you're deciding between and compare them side by side. No account needed.",
        },
        href: "/shortlist",
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.fast.title",
          message: "Pages load faster",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.fast.body",
          message: "Charts show up right away, even on slow campus Wi-Fi.",
        },
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.timeframe.title",
          message: "Look at recent years",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.timeframe.body",
          message:
            "Switch any page to the last 5 or 10 years when all time is too much.",
        },
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.browse.title",
          message: "Subjects, instructors and semesters",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.browse.body",
          message:
            "Browse every department, see who taught what and when, and go back to Fall 1996.",
        },
        href: "/terms",
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.everyone.title",
          message: "Easier for everyone to read",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.everyone.body",
          message:
            "Dark mode, a high contrast mode, and the site in Spanish and Chinese. Find them in the footer.",
        },
      },
    ],
  },
];
