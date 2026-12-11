import { describe, expect, it } from "vitest";
import { tableCsv } from "./table-csv.ts";

const provenance = {
  rows: [
    ["Chart", "DENISE RATTERMAN, Fall 2018 to Spring 2026"],
    ["Page", "https://madgrades.com/courses/herh?instructorId=0000428668"],
    ["Source", "UW-Madison Office of the Registrar grade reports"],
  ],
} as const;

describe("tableCsv", () => {
  it("writes a cell's source links as URLs, not their link text", () => {
    const csv = tableCsv(
      {
        head: ["Term", "GPA", "Source"],
        rows: [
          [
            { text: "Spring 2026", links: [] },
            { text: "3.07", links: [] },
            {
              text: "Grade Report pp. 202–205(CSV)",
              links: [
                "https://madgrades.com/sources/pdf/1264.pdf#page=202",
                "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L4335-L4360",
              ],
            },
          ],
        ],
      },
      provenance,
    );
    expect(csv.split("\r\n")[1]).toBe(
      "Spring 2026,3.07,https://madgrades.com/sources/pdf/1264.pdf#page=202 https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L4335-L4360",
    );
  });

  it("ends with the chart's scope, page and source after a blank line", () => {
    const csv = tableCsv(
      {
        head: ["Grade", "Share", "Students"],
        rows: [
          [
            { text: "A", links: [] },
            { text: "31.7%", links: [] },
            { text: "727", links: [] },
          ],
        ],
      },
      provenance,
    );
    expect(csv).toBe(
      [
        "Grade,Share,Students",
        "A,31.7%,727",
        "",
        'Chart,"DENISE RATTERMAN, Fall 2018 to Spring 2026"',
        "Page,https://madgrades.com/courses/herh?instructorId=0000428668",
        "Source,UW-Madison Office of the Registrar grade reports",
        "",
      ].join("\r\n"),
    );
  });

  it("quotes cells with commas, quotes or line breaks", () => {
    const csv = tableCsv(
      {
        head: ["Grade", "Students"],
        rows: [
          [
            { text: " A ", links: [] },
            { text: '2,366 "x"', links: [] },
          ],
        ],
      },
      { rows: [] },
    );
    expect(csv).toBe('Grade,Students\r\nA,"2,366 ""x"""\r\n');
  });
});
