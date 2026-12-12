import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../i18n/i18n.ts";
import ChartCard from "./chart-card.astro";

describe("ChartCard", () => {
  it("renders a Bars | Table toggle by default alongside action slot", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(ChartCard, {
        props: {
          title: "Cumulative",
          subtitle: "Fall 2020 to Spring 2026",
          filterResults: true,
        },
        slots: {
          default:
            '<figure><div class="chart"></div><div class="visually-hidden"><table></table></div></figure>',
          action: '<button type="button">Save</button>',
        },
      }),
    );
    expect(html).toContain("Cumulative");
    expect(html).toContain("Fall 2020 to Spring 2026");
    expect(html).toContain("data-filter-results");
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Chart view"');
    expect(html).toContain('data-chart-view="chart"');
    // The chart button names what the chart draws, never just "Chart".
    expect(html).toMatch(/<span[^>]*>Bars<\/span>/);
    expect(html).not.toMatch(/<span[^>]*>Chart<\/span>/);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('data-chart-view="table"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Save");
  });

  it("omits the toggle when tableToggle is false", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(ChartCard, {
        props: {
          title: "GPA by term",
          tableToggle: false,
        },
        slots: {
          default: "<p>Chart</p>",
        },
      }),
    );
    expect(html).not.toContain("data-chart-view");
    expect(html).not.toContain('class="toolbar"');
  });

  it("omits a redundant subtitle when the title already includes it", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(ChartCard, {
        props: {
          title: "Cumulative vs. BOYUAN ZOU (Spring 2025)",
          subtitle: "Spring 2025",
        },
        slots: {
          default: '<div class="visually-hidden"><table></table></div>',
        },
      }),
    );
    expect(html).toContain("Cumulative vs. BOYUAN ZOU (Spring 2025)");
    expect(html).not.toContain('class="subtitle"');
  });

  it("renders the toolbar below the figure and footer slot below the toolbar", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(ChartCard, {
        props: { title: "Cumulative" },
        slots: {
          default:
            '<figure><div class="chart">Chart body</div><div class="visually-hidden"><table></table></div></figure>',
          action: '<button type="button" data-save-chart>PNG</button>',
          footer: '<div class="source-attribution">Source line</div>',
        },
      }),
    );
    const chartIdx = html.indexOf("Chart body");
    const toolbarIdx = html.indexOf('role="group"');
    const footerIdx = html.indexOf("Source line");
    expect(chartIdx).toBeGreaterThan(-1);
    expect(toolbarIdx).toBeGreaterThan(chartIdx);
    expect(footerIdx).toBeGreaterThan(toolbarIdx);
  });

  it("translates the toggle labels in Chinese", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("zh-CN", () =>
      container.renderToString(ChartCard, {
        props: { title: "累计" },
        slots: {
          default: '<div class="visually-hidden"><table></table></div>',
        },
      }),
    );
    expect(html).toContain("图表");
    expect(html).toContain("表格");
  });

  it("renders Dots | Bars | Table defaulting to Dots when dotsToggle is enabled", async () => {
    const container = await AstroContainer.create();
    const en = await withLocale("en", () =>
      container.renderToString(ChartCard, {
        props: { title: "GPA by term", dotsToggle: true },
        slots: {
          default: '<div class="visually-hidden"><table></table></div>',
        },
      }),
    );
    expect(en).toContain('data-view="dots"');
    expect(en).toContain('data-chart-view="dots" aria-pressed="true"');
    expect(en).toContain('data-chart-view="chart" aria-pressed="false"');
    expect(en).toContain('data-chart-view="table" aria-pressed="false"');
    const dotsIdx = en.indexOf('data-chart-view="dots"');
    const barsIdx = en.indexOf('data-chart-view="chart"');
    const tableIdx = en.indexOf('data-chart-view="table"');
    expect(dotsIdx).toBeGreaterThan(-1);
    expect(barsIdx).toBeGreaterThan(dotsIdx);
    expect(tableIdx).toBeGreaterThan(barsIdx);
    expect(en).toContain("Dots");
    expect(en).toContain("Bars");
    expect(en).toContain("Table");
    expect(en.match(/<svg[^>]*class="icon/g)?.length).toBeGreaterThanOrEqual(3);

    const zh = await withLocale("zh-CN", () =>
      container.renderToString(ChartCard, {
        props: { title: "各学期 GPA", dotsToggle: true },
        slots: {
          default: '<div class="visually-hidden"><table></table></div>',
        },
      }),
    );
    expect(zh).toContain("散点");
    expect(zh).toContain("柱状");
    expect(zh).toContain("表格");
  });

  it("uses downloadName for the CSV button filename when provided", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(ChartCard, {
        props: {
          title: "Cumulative",
          downloadName: "MATH 222 cumulative",
        },
        slots: {
          default: '<div class="visually-hidden"><table></table></div>',
        },
      }),
    );
    expect(html).toContain('data-csv-filename="math-222-cumulative"');
  });
});
