import type { WhatsNewEntry } from "./whats-new-entry.ts";

/**
 * The What's new changelog, newest first. Adding an entry is one object at
 * the top of this list (then `npm run messages` for its copy); a semester's
 * new grades are just `{ kind: "grades", id, date, term }`.
 */
export const whatsNewEntries: readonly WhatsNewEntry[] = [
  {
    kind: "feature",
    id: "gpa-math",
    date: "2026-12-10",
    title: /*i18n*/ {
      id: "whatsNew.gpaMath.title",
      message: "See the math behind every GPA",
    },
    summary: /*i18n*/ {
      id: "whatsNew.gpaMath.summary",
      message:
        "Tap the † next to a GPA to see how it was worked out and open the registrar report it came from.",
    },
    href: "/courses/gxsj#sources",
  },
  {
    kind: "feature",
    id: "cite-and-print",
    date: "2026-12-10",
    title: /*i18n*/ {
      id: "whatsNew.citeAndPrint.title",
      message: "Cite or print any page",
    },
    summary: /*i18n*/ {
      id: "whatsNew.citeAndPrint.summary",
      message:
        "Share now has a ready-to-copy citation for your paper, and pages print cleanly on plain paper.",
    },
    href: "/courses/gxsj",
  },
  {
    kind: "launch",
    id: "new-madgrades",
    date: "2026-12-09",
    title: /*i18n*/ {
      id: "whatsNew.launch.title",
      message: "Meet the new Madgrades",
    },
    summary: /*i18n*/ {
      id: "whatsNew.launch.summary",
      message:
        "Same grades and the same links you know, rebuilt to be faster and easier to read on your phone.",
    },
    highlights: [
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.fast.title",
          message: "Pages load faster",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.fast.body",
          message: "Charts show up right away, even on slow campus Wi-Fi.",
        },
        href: "/search",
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
          id: "whatsNew.launch.timeframe.title",
          message: "Look at recent years",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.timeframe.body",
          message:
            "Switch any page to the last 5 or 10 years when all time is too much.",
        },
        href: "/subjects",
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
          id: "whatsNew.launch.phone.title",
          message: "Made for your phone",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.phone.body",
          message:
            "The grade chart comes first, and filters fold into one sheet.",
        },
        href: "/courses/gxsj",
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
