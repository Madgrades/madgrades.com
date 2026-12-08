import { experimental_AstroContainer as AstroContainer } from "astro/container";
import GpaChart from "./gpa-chart.astro";

describe("GpaChart", () => {
  it("breaks the line at a term without grades and never shows it as 0", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021", "Fall 2021"],
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            values: [3.1, undefined, 3.2],
          },
        ],
      },
    });
    expect(html).toContain("No grades");
    expect(html).not.toMatch(/>0\.00?</);
    // Two runs, one per side of the gap.
    expect(html.match(/class="line[ "]/g)).toHaveLength(2);
  });

  it("shows a legend only when comparing", async () => {
    const container = await AstroContainer.create();
    const one = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [{ name: "A", tone: "primary", values: [3, 3.1] }],
      },
    });
    const two = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [
          { name: "First course", tone: "primary", values: [3, 3.1] },
          { name: "Second course", tone: "compare", values: [2.5, 2.6] },
        ],
      },
    });
    expect(one).not.toContain('class="legend"');
    expect(two).toMatch(/class="legend[^"]*"/);
  });
});

describe("GpaChart tooltips", () => {
  it("gives each term a focusable column with every line's GPA", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [
          { name: "Cumulative", tone: "primary", values: [3.04, 3.1] },
          { name: "OLSON", tone: "compare", values: [undefined, 3.5] },
        ],
      },
    });
    expect(html.match(/class="column (start|end)/g)).toHaveLength(2);
    // One tab stop; arrow keys move between terms.
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain("Cumulative: 3.04");
    expect(html).toContain("OLSON: no grades");
    expect(html).toContain("OLSON: 3.50");
  });

  it("draws a single term as a dot with its tooltip", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020"],
        series: [{ name: "Cumulative", tone: "primary", values: [3.2] }],
      },
    });
    expect(html).toMatch(/class="dot[ "]/);
    expect(html).toContain("Average GPA: 3.20");
  });
});
