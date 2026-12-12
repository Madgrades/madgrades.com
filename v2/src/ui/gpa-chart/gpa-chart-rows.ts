// The GPA chart's parts that repeat for every term (up to about 60): bars,
// columns with their tips, x-axis ticks and the table's rows, each built as
// one string (ui/markup). gpa-chart.astro works out the geometry.
import { termFootnoteMark } from "../../domain/share/footnote-mark.ts";
import {
  termCitationId,
  termReportRow,
} from "../../domain/course/term-citations.ts";
import {
  formatPdfPages,
  inlinePdfHref,
  plainCsvHref,
  type TermSource,
} from "../../domain/course/term-source.ts";
import { fewGradesBelow } from "../../domain/grades/grades.ts";
import { formatCompactCount, formatShortGpa } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import { attr, markup, type Markup } from "../markup/markup.ts";
import { termSourceLinksMarkup } from "../term-report-link/term-source-links.ts";
import { gpaChartMessages as m } from "./gpa-chart.messages.ts";
import type { GpaSeries } from "./gpa-series.ts";

export interface GpaBar {
  readonly x: string;
  readonly y: string;
  readonly width: string;
  readonly height: string;
  readonly active: boolean;
  readonly outOfWindow: boolean;
  /** Rests on fewer than `fewGradesBelow` grades. */
  readonly few: boolean;
}

export interface GpaColumn {
  readonly term: string;
  readonly id: string;
  readonly style: string;
  readonly side: "start" | "end";
  readonly active: boolean;
  readonly outOfWindow: boolean;
  readonly href: string | undefined;
  readonly tabIndex: number;
  readonly actionLabel: string | undefined;
  readonly values: readonly {
    readonly name: string;
    readonly tone: GpaSeries["tone"];
    readonly value: number | undefined;
    /** The A to F grades behind `value`. */
    readonly graded: number | undefined;
    /** The mark's `--y-bars` and `--y-dots`, when there is a value. */
    readonly markStyle: string | undefined;
  }[];
}

const state = (item: { active: boolean; outOfWindow: boolean }) =>
  `${item.active ? " active" : ""}${item.outOfWindow ? " out-of-window" : ""}`;

const isFew = (graded: number | undefined) =>
  graded !== undefined && graded < fewGradesBelow;

/** Each series' bars, one group per series. */
export function barsMarkup(
  drawn: readonly { tone: GpaSeries["tone"]; bars: readonly GpaBar[] }[],
): Markup {
  return markup`${drawn.map(
    (s) =>
      markup`<g class="series ${s.tone}">${s.bars.map(
        (bar) =>
          markup`<rect class="bar-gpa${state(bar)}${bar.few ? " few" : ""}" x="${bar.x}" y="${bar.y}" width="${bar.width}" height="${bar.height}"/>`,
      )}</g>`,
  )}`;
}

/** The term columns: their marks, tip and, when it filters, the link. */
export function columnsMarkup(columns: readonly GpaColumn[]): Markup {
  const tapAgainClear = t(m.tapAgainClear);
  const tapAgainFilter = t(m.tapAgainFilter);
  return markup`${columns.map((column) => {
    const marks = column.values.map((v) =>
      v.markStyle === undefined
        ? undefined
        : markup`<span class="mark ${v.tone}${isFew(v.graded) ? " few" : ""}" style="${v.markStyle}"></span>`,
    );
    const tipRows = column.values.map(
      (v) =>
        markup`<span class="tip-row"><span class="swatch ${v.tone}"></span>${
          v.value === undefined || v.graded === undefined
            ? t(m.tipNoGrades, { name: v.name })
            : t(isFew(v.graded) ? m.tipFewGrades : m.tipValue, {
                name: v.name,
                gpa: formatShortGpa(v.value),
                count: v.graded,
              })
        }</span>`,
    );
    const tip = markup`<strong>${column.term}</strong>${tipRows}`;
    return column.href !== undefined
      ? markup`<a class="column ${column.side} clickable${state(column)}" href="${column.href}" style="${column.style}" tabindex="${column.tabIndex}"${attr("aria-label", column.actionLabel)} aria-describedby="${column.id}"${attr("aria-current", column.active ? "true" : undefined)}>${marks}<div class="tip" id="${column.id}">${tip}<span class="tip-hint">${column.active ? tapAgainClear : tapAgainFilter}</span></div></a>`
      : markup`<div class="column ${column.side}${state(column)}" style="${column.style}" role="img" tabindex="${column.tabIndex}" aria-labelledby="${column.id}">${marks}<div class="tip" id="${column.id}">${tip}</div></div>`;
  })}`;
}

/**
 * Whether the index-th of `count` term labels shows when only every
 * `every`-th fits. Counted back from the newest term, so the last term is
 * always labelled; the first is too, in place of the label just after it,
 * so the axis names the chart's whole range.
 */
export function isLabelledTerm(
  index: number,
  count: number,
  every: number,
): boolean {
  const last = count - 1;
  const firstOnGrid = last % every;
  if (index === 0) {
    return true;
  }
  return index !== firstOnGrid && (last - index) % every === 0;
}

/** The x-axis term labels, thinned on desktop and on phones. */
export function xTicksMarkup(
  terms: readonly string[],
  every: { readonly desktop: number; readonly phone: number },
  leftOf: (index: number) => string,
): Markup {
  return markup`${terms.map((term, index) => {
    const classes = [
      isLabelledTerm(index, terms.length, every.desktop) ? "" : "thin",
      isLabelledTerm(index, terms.length, every.phone) ? "" : "minor",
    ]
      .filter((c) => c !== "")
      .join(" ");
    return markup`<span${attr("class", classes === "" ? undefined : classes)} style="left:${leftOf(index)}">${term}</span>`;
  })}`;
}

/** The table view's rows, newest term first, with each term's sources. */
export function tableRowsMarkup(table: {
  readonly terms: readonly string[];
  readonly series: readonly GpaSeries[];
  readonly rowSources: readonly (TermSource | undefined)[];
  readonly hasSources: boolean;
  readonly reportable: boolean;
  /**
   * The chart's citation list prefix (`termCitationId`); each row's GPA then
   * links to its term's row there, which shows its counts and report.
   */
  readonly citationIdPrefix?: string | undefined;
}): Markup {
  const { terms, series, rowSources, citationIdPrefix } = table;
  const paired = series.length > 1;
  const noGradesLabel = t(m.noGrades);
  const csvLabel = t(m.sourceCsv);
  const reportTitle = t(m.sourceReportTitle);
  return markup`${[...terms.keys()].reverse().map((index) => {
    const termLabel = terms[index] ?? "";
    const source = rowSources[index];
    const pages = source === undefined ? undefined : formatPdfPages(source);
    const pdfHref = source === undefined ? undefined : inlinePdfHref(source);
    const csvHref =
      source === undefined ? undefined : plainCsvHref(source.cleanCsvUrl);
    // The row's GPA: a second series' (an instructor's) when it has one that
    // term, else the first's. Its citation row holds the same term's counts.
    const citedSeries =
      series.length > 1 && series[1]?.values[index] !== undefined ? 1 : 0;
    const rowGpa = series[citedSeries]?.values[index];
    const citeHref =
      citationIdPrefix === undefined ||
      source === undefined ||
      (pdfHref === undefined && csvHref === undefined)
        ? undefined
        : `#${termCitationId(citationIdPrefix, source.termCode)}`;
    const report =
      table.reportable &&
      source !== undefined &&
      (pdfHref !== undefined || csvHref !== undefined)
        ? {
            className: "source-report-btn",
            row: termReportRow(
              { termCode: source.termCode, termLabel, gpa: rowGpa },
              source,
              { pdfHref, pdfPages: pages, csvHref },
            ),
            label: t(m.sourceReportAria, { term: termLabel }),
            title: reportTitle,
          }
        : undefined;
    const cells = series.map((s, seriesIndex) => {
      const value = s.values[index];
      const cite =
        value === undefined ||
        seriesIndex !== citedSeries ||
        citeHref === undefined
          ? undefined
          : markup`<a class="term-cite" href="${citeHref}" aria-label="${t(m.termCiteAria, { term: termLabel })}">${termFootnoteMark}</a>`;
      // The grades each GPA rests on, which the key's hollow dot and faded
      // bar refer to; blank with no grades, never 0.
      const graded = value === undefined ? undefined : s.graded[index];
      const count = graded === undefined ? "" : formatCompactCount(graded);
      // A pair's table has no room for two Grades columns on a phone, so
      // there the count also sits under the GPA (gpa-chart.astro shows one
      // or the other); the CSV keeps only the column.
      const inline =
        paired && graded !== undefined
          ? markup`<span class="graded-inline" data-csv-skip>${t(m.tableGradesInline, { n: graded, count })}</span>`
          : undefined;
      return markup`<td data-sort="${value === undefined ? "" : String(value)}">${value === undefined ? noGradesLabel : formatShortGpa(value)}${cite}${inline}</td><td class="graded-cell" data-sort="${graded === undefined ? "" : String(graded)}"${attr("data-csv-value", graded === undefined ? undefined : String(graded))}>${count}</td>`;
    });
    const sourceCell = table.hasSources
      ? markup`<td class="source-cell"><span class="source-cell-inner">${termSourceLinksMarkup(
          {
            pdfHref,
            pdfLabel:
              pages === undefined
                ? t(m.sourcePdf)
                : // "p. 230" stays on one line when the cell wraps.
                  t(m.sourcePdfWithPages, {
                    pages: pages.replace(" ", "\u00a0"),
                  }),
            csvHref,
            csvLabel,
            csvWrapClass: "source-csv-wrap",
            report,
          },
        )}</span></td>`
      : undefined;
    return markup`<tr><th scope="row" data-sort="${index}">${termLabel}</th>${cells}${sourceCell}</tr>`;
  })}`;
}
