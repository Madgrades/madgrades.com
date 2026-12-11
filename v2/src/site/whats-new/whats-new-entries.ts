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
        "Rebuilt for data accuracy and serving speed, with a fresh look that still feels like the old Madgrades.",
    },
    // The first four open the beta welcome. The ids keep links to the
    // entries these used to be working.
    highlights: [
      {
        id: "gpa-math",
        title: /*i18n*/ {
          id: "whatsNew.launch.sources.title",
          message: "Every piece of data shows its sources",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.sources.body",
          message:
            "We've rearchitected the data parsing and extracting stack for improved accuracy, provenance, and maintainability. We propagate the source of every number and calculation we get from the PDF archives onto the website itself. You can tap the † beside GPAs for the math, open the exact page of the registrar's PDF, download the CSV, or report a data issue.",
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
            "Quickly get the data you need without scrolling; the grade chart comes with filters and other tools readily available.",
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
            "Keep the courses you're deciding between and compare them side by side, or share the list with a friend. No account needed.",
        },
        href: "/shortlist",
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.fast.title",
          message: "Pages load fast... like really fast",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.fast.body",
          message:
            "Aside from the extraction backend, we've also rearchitected the backend and frontend serving stack to serve all pages within ~50ms cached, or ~100ms cold. For this we have good old fashioned server-side-rendering to thank. Charts show up right away, even on slow campus wifi.",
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
            "We improved the dark mode, but we also introduce accessibility features: a high contrast mode, striped bars for comparing courses. Additionally the website is translated to Spanish and Chinese if you prefer to read in those languages.",
        },
      },
      {
        title: /*i18n*/ {
          id: "whatsNew.launch.corrections.title",
          message: "Fixing data along the way",
        },
        body: /*i18n*/ {
          id: "whatsNew.launch.corrections.body",
          message:
            "While rebuilding we went back through every grade report and fixed what we found, like 2,250 instructor names stored last name first and French course titles with broken accents. We also built a verifier that checks the numbers against the registrar's PDFs all the way to what you see on the site.",
        },
        href: "https://github.com/Madgrades/madgrades-verifier",
      },
    ],
  },
];
