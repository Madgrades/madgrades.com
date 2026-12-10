import {
  buildDataIssueLinks,
  buildTermReportMailto,
} from "./data-issue-report.ts";
import type { TermSource } from "./term-source.ts";

const spring2026: TermSource = {
  termCode: 1264,
  pdfPageStart: 110,
  pdfPageEnd: 111,
  cleanCsvLineStart: 421,
  cleanCsvLineEnd: 424,
  rawCsvLineStart: 812,
  rawCsvLineEnd: 815,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=110",
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L421-L424",
  rawCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv#L812-L815",
};

describe("buildDataIssueLinks", () => {
  it("builds pre-filled mailto and GitHub issue URLs with filters and provenance", () => {
    const { mailtoUrl, githubUrl } = buildDataIssueLinks({
      entityKind: "course",
      entityName: "COMP SCI 577: Introduction to Algorithms",
      entityCode: "gxsj",
      pagePath:
        "/courses/gxsj/introduction-to-algorithms?termCode=1264&instructorId=0006043085",
      termFilter: "Spring 2026",
      instructorFilter: "MARC RENAULT",
      termSource: spring2026,
    });

    expect(mailtoUrl.startsWith("mailto:hello@madgrades.com?subject=")).toBe(
      true,
    );
    expect(mailtoUrl).not.toContain("+");

    const parsedGithub = new URL(githubUrl);
    expect(parsedGithub.origin + parsedGithub.pathname).toBe(
      "https://github.com/Madgrades/madgrades-extractor/issues/new",
    );
    expect(parsedGithub.searchParams.get("title")).toBe(
      "Data issue: COMP SCI 577: Introduction to Algorithms",
    );
    const body = parsedGithub.searchParams.get("body") ?? "";
    expect(body).toContain(
      "Entity: COMP SCI 577: Introduction to Algorithms (course gxsj)",
    );
    expect(body).toContain(
      "Page: https://madgrades.com/courses/gxsj/introduction-to-algorithms?termCode=1264&instructorId=0006043085",
    );
    expect(body).toContain("Semester: Spring 2026");
    expect(body).toContain("Instructor: MARC RENAULT");
    expect(body).toContain(`PDF (pp. 110\u2013111): ${spring2026.pdfUrl}`);
    expect(body).toContain(`CSV (L421-L424): ${spring2026.cleanCsvUrl}`);
    expect(body).toContain(`Raw CSV (L812-L815): ${spring2026.rawCsvUrl}`);
    expect(body).toContain("What looks wrong:");
  });

  it("omits filter and provenance lines when not active", () => {
    const { githubUrl } = buildDataIssueLinks({
      entityKind: "subject",
      entityName: "COMP SCI: Computer Sciences",
      entityCode: "266",
      pagePath: "/subjects/266",
    });
    const body = new URL(githubUrl).searchParams.get("body") ?? "";
    expect(body).toContain("Entity: COMP SCI: Computer Sciences (subject 266)");
    expect(body).toContain("Page: https://madgrades.com/subjects/266");
    expect(body).not.toContain("Semester:");
    expect(body).not.toContain("Instructor:");
    expect(body).not.toContain("PDF");
  });
});

describe("buildTermReportMailto", () => {
  it("pre-fills course code, term, GPA, same-origin PDF URL, and plain CSV URL", () => {
    const mailto = buildTermReportMailto({
      entityName: "COMP SCI 577: Introduction to Algorithms",
      entityCode: "gxsj",
      pagePath: "/courses/gxsj/introduction-to-algorithms",
      termLabel: "Spring 2026",
      gpa: 3.314,
      termSource: spring2026,
    });

    expect(mailto.startsWith("mailto:hello@madgrades.com?subject=")).toBe(true);
    expect(mailto).not.toContain("+");

    const parsed = new URL(mailto);
    expect(parsed.searchParams.get("subject")).toBe(
      "Data issue: COMP SCI 577: Introduction to Algorithms (Spring 2026)",
    );
    const body = parsed.searchParams.get("body") ?? "";
    expect(body).toContain(
      "Course: COMP SCI 577: Introduction to Algorithms (gxsj)",
    );
    expect(body).toContain(
      "Page: https://madgrades.com/courses/gxsj/introduction-to-algorithms",
    );
    expect(body).toContain("Term: Spring 2026");
    expect(body).toContain("GPA: 3.31");
    expect(body).toContain(
      "PDF (pp. 110\u2013111): https://madgrades.com/sources/pdf/1264.pdf#page=110",
    );
    expect(body).toContain(
      "CSV (L421-L424): https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421-L424",
    );
  });

  it("omits GPA when unavailable", () => {
    const mailto = buildTermReportMailto({
      entityName: "COMP SCI 577: Introduction to Algorithms",
      entityCode: "gxsj",
      pagePath: "/courses/gxsj/introduction-to-algorithms",
      termLabel: "Spring 2026",
      termSource: spring2026,
    });
    const body = new URL(mailto).searchParams.get("body") ?? "";
    expect(body).not.toContain("GPA:");
  });
});
