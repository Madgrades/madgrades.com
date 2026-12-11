// @vitest-environment jsdom
import { fillTermReport } from "./term-report-click.ts";

function page(rowHtml: string): HTMLAnchorElement {
  document.body.innerHTML = `<div data-report-name="COMP SCI 577: Introduction to Algorithms" data-report-code="gxsj" data-report-path="/courses/gxsj/introduction-to-algorithms"><ul><li>${rowHtml}</li></ul></div>`;
  const link = document.querySelector<HTMLAnchorElement>("a[data-term-report]");
  if (link === null) {
    throw new Error("no report link");
  }
  return link;
}

describe("fillTermReport", () => {
  it("fills the row's mailto from its links, data attributes and the page's entity", () => {
    const link = page(
      `<a href="/sources/pdf/1264.pdf#page=110">Grade Report pp. 110–111</a>
       <a href="https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421-L424">CSV</a>
       <a href="mailto:hello@madgrades.com?subject=Data%20issue" data-term-report="Spring 2026" data-gpa="3.31" data-pages="pp. 110–111" data-lines="L421-L424"><svg><path></path></svg></a>`,
    );
    const icon = link.querySelector("path");
    if (icon === null) {
      throw new Error("no icon");
    }
    fillTermReport({ target: icon } as unknown as Event);
    const url = new URL(link.href);
    expect(url.searchParams.get("subject")).toBe(
      "Data issue: COMP SCI 577: Introduction to Algorithms (Spring 2026)",
    );
    expect(url.searchParams.get("body")).toBe(
      [
        "Course: COMP SCI 577: Introduction to Algorithms (gxsj)",
        "Page: https://madgrades.com/courses/gxsj/introduction-to-algorithms",
        "Term: Spring 2026",
        "GPA: 3.31",
        "PDF (pp. 110–111): https://madgrades.com/sources/pdf/1264.pdf#page=110",
        "CSV (L421-L424): https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421-L424",
        "",
        "What looks wrong:",
        "",
      ].join("\n"),
    );
  });

  it("leaves other links alone", () => {
    const link = page(
      `<a href="/sources/pdf/1264.pdf">PDF</a><a href="mailto:x@y.z" data-term-report="Fall 2020"></a>`,
    );
    const pdf = document.querySelector('a[href$=".pdf"]');
    if (pdf === null) {
      throw new Error("no pdf link");
    }
    fillTermReport({ target: pdf } as unknown as Event);
    expect(link.getAttribute("href")).toBe("mailto:x@y.z");
  });
});
