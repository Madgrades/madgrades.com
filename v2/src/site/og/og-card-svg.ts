import {
  formatCount,
  formatShortGpa,
  formatWholePercent,
} from "../../i18n/format.ts";
import { gpaScalePlace } from "../../domain/grades/gpa-scale.ts";
import {
  gpaGrades,
  gpaOf,
  gradedTotal,
  sharesOf,
  type Grades,
} from "../../domain/grades/grades.ts";

/** Dimensions of every Open Graph card image, in pixels. */
export const ogCardWidth = 1200;
export const ogCardHeight = 630;

// Warm-paper almanac palette matching src/theme/tokens.css.
const colorBg = "#f7f5f0";
const colorTint = "#eeeae1";
const colorHeading = "#15130f";
const colorMuted = "#645d52";
const colorAccent = "#c5050c";
const colorHistBar = "#c95f5e";
const colorHistBarPeak = "#c5050c";
const colorHistLabelPeak = "#b00a10";
const colorBorder = "#ddd7cb";
const colorGrid = "#e6e1d6";

const serifFont = "Source Serif 4";
const sansFont = "Source Sans 3";

// The Madgrades "M" mark path from src/ui/logo/logo.astro (viewBox 0 0 400 400).
const logoMarkPath =
  "M179.5.6C144.7 4.3 97 23.1 78.8 40.2C78.1 40.9 75.7 42.8 73.5 44.5C68.1 48.5 50.2 66.3 45.4 72.5C43.3 75.2 40.9 78.1 40.2 78.8C25.8 94.1 8.5 134.3 2.3 166.7C-.1 179.2-.1 220.8 2.3 233.2C5.8 251.8 11.7 271.6 13.6 271.4C14.1 271.4 23.5 259.9 34.5 245.9C153.2 94.8 162.4 83.6 176.9 74C185.9 68 203.7 72.1 214.8 82.7C220.2 87.8 220.4 83.8 212 129.5C202.7 180.3 200.3 201.3 203 208.4C206.6 217.9 226.2 200.1 269 148.5C284 130.3 300.7 111.1 306 105.8L315.7 96 320.9 96C330.1 96 346.4 102.5 351.9 108.4C354.6 111.3 355 107.1 347.5 155C334.5 237.3 333.8 247.4 341.3 251.5C348.4 255.3 359.4 252.2 378.2 241.2C384.6 237.4 391.7 233.8 393.9 233C399.2 231.3 399.5 229.3 399.4 199C399.3 169.2 397.5 158.1 388.3 131.6C382.7 115.7 366.8 86.3 359.8 78.8C359.1 78.1 356.7 75.2 354.6 72.5C349.8 66.3 331.9 48.5 326.5 44.5C324.3 42.8 321.9 40.9 321.2 40.2C294 14.5 226.6-4.4 179.5.6M102.9 231.8C78.8 261.5 59.3 284.7 40.7 306C37.6 309.6 35 312.9 35 313.3C35 314 39.5 320.5 41 322C41.3 322.3 42.8 324.3 44.4 326.5C48.2 331.7 68.3 351.7 73.5 355.6C75.7 357.2 78.1 359.1 78.8 359.8C102.9 382.5 154.5 399.5 200 399.5C245.5 399.5 297.1 382.5 321.2 359.8C321.9 359.1 324.3 357.2 326.5 355.5C331.9 351.5 349.8 333.7 354.6 327.5C356.7 324.8 359 321.9 359.7 321.2C364.7 315.9 383.9 282.8 380.9 284.5C380.1 285 377 287 374 289C345 308.5 312.2 315.5 295.9 305.7C278.9 295.5 274.6 270.8 281.4 223.5C282.2 218 283.2 211 283.5 208L284.2 202.5 267.8 219.5C235.1 253.3 193.2 289.7 179.3 296.6C170.8 300.8 146.2 296.6 132.6 288.6C123 283 122.7 263.9 131.4 201.2C132.2 195.9 131.5 196.7 102.9 231.8";

/** Data rendered on a course or subject Open Graph card. */
export interface GradeCardInput {
  /** Short uppercase eyebrow, such as "COMP SCI 577" or "COMP SCI · 142 COURSES". */
  readonly eyebrow: string;
  /** The course or subject title. */
  readonly title: string;
  /** Cumulative grade counts, or none when no grades have been reported. */
  readonly grades: Grades;
  /** The terms the GPA sums, such as "Fall 1996 to Spring 2026". */
  readonly range: string | undefined;
}

/** Data rendered on the shortlist Open Graph card. */
export interface ShortlistCardInput {
  /** Short uppercase eyebrow, such as "COURSE SHORTLIST" or "3 SAVED COURSES". */
  readonly eyebrow: string;
  /** Main card title. */
  readonly title: string;
  /** Short subtitle shown below the title when no combined grades are available. */
  readonly subtitle: string;
  /** Combined grades for shared shortlist courses, or none for the generic card. */
  readonly grades: Grades;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Wraps `text` into at most `maxLines` lines of roughly `maxChars` characters,
 * adding an ellipsis if the final line is truncated.
 */
export function wrapLines(
  text: string,
  maxChars: number,
  maxLines: number,
): readonly string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }
  const lines: string[] = [];
  let current = "";
  let index = 0;

  while (index < words.length) {
    const word = words[index] ?? "";
    const candidate = current === "" ? word : `${current} ${word}`;
    if (candidate.length <= maxChars || current === "") {
      current = candidate;
      index++;
    } else {
      lines.push(current);
      current = "";
      if (lines.length === maxLines - 1) {
        const rest = words.slice(index).join(" ");
        lines.push(
          rest.length > maxChars
            ? `${rest.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`
            : rest,
        );
        return lines;
      }
    }
  }
  if (current !== "") {
    lines.push(
      current.length > maxChars
        ? `${current.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`
        : current,
    );
  }
  return lines;
}

function gpaScaleText(gpa: number): string {
  const place = gpaScalePlace(gpa);
  return place.kind === "near"
    ? `about ${place.grade}`
    : `between ${place.lower} and ${place.upper}`;
}

function frameAndHeader(kicker: string): string {
  return [
    `<rect width="${ogCardWidth}" height="${ogCardHeight}" fill="${colorBg}" />`,
    `<rect x="0" y="0" width="${ogCardWidth}" height="8" fill="${colorAccent}" />`,
    `<rect x="1" y="9" width="${ogCardWidth - 2}" height="${ogCardHeight - 10}" fill="none" stroke="${colorBorder}" stroke-width="2" />`,
    // Madgrades black M mark (44x44 at x=64, y=48)
    `<g transform="translate(64 48) scale(0.11)">`,
    `  <path fill="${colorHeading}" fill-rule="evenodd" d="${logoMarkPath}" />`,
    `</g>`,
    `<text x="122" y="81" font-family="${serifFont}" font-size="34" font-weight="700" fill="${colorHeading}">Madgrades</text>`,
    `<text x="1136" y="77" text-anchor="end" font-family="${sansFont}" font-size="17" font-weight="600" letter-spacing="1.8" fill="${colorMuted}">${escapeXml(kicker)}</text>`,
    `<line x1="64" y1="114" x2="1136" y2="114" stroke="${colorBorder}" stroke-width="1.5" />`,
  ].join("\n");
}

function renderBarChart(
  shares: readonly { readonly grade: string; readonly share: number }[],
  showPercentLabels: boolean,
): string {
  const chartLeft = 432;
  const chartWidth = 704;
  const chartTop = 368;
  const chartBottom = 532;
  const maxBarHeight = chartBottom - chartTop;

  const maxShare = Math.max(...shares.map((s) => s.share), 0.01);
  // Scale ceiling nicely so the peak bar reaches ~85% of the plot height.
  const ceiling = maxShare / 0.88;
  const peakShare = Math.max(...shares.map((s) => s.share));

  const barWidth = 72;
  const gap = 28;
  const totalBarsWidth = shares.length * barWidth + (shares.length - 1) * gap;
  const startX = chartLeft + Math.round((chartWidth - totalBarsWidth) / 2);

  const gridLines = [0.25, 0.5, 0.75, 1].map((fraction) => {
    const y = Math.round(chartBottom - maxBarHeight * fraction);
    return `<line x1="${chartLeft}" y1="${y}" x2="${chartLeft + chartWidth}" y2="${y}" stroke="${colorGrid}" stroke-width="1" />`;
  });

  const bars = shares.map((item, i) => {
    const x = startX + i * (barWidth + gap);
    const isPeak = item.share > 0 && item.share === peakShare;
    const rawHeight = Math.round((item.share / ceiling) * maxBarHeight);
    const barHeight = item.share > 0 ? Math.max(6, rawHeight) : 2;
    const y = chartBottom - barHeight;
    const fill = isPeak ? colorHistBarPeak : colorHistBar;
    const pct = formatWholePercent(item.share, "en");
    const centerX = x + Math.round(barWidth / 2);

    const elements = [
      `<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="6" fill="${fill}" />`,
    ];
    elements.push(
      `<text x="${centerX}" y="${chartBottom + 32}" text-anchor="middle" font-family="${sansFont}" font-size="22" font-weight="${isPeak ? "800" : "500"}" fill="${isPeak ? colorHistLabelPeak : colorMuted}">${escapeXml(item.grade)}</text>`,
    );
    if (isPeak) {
      elements.push(
        `<line x1="${centerX - 14}" y1="${chartBottom + 38}" x2="${centerX + 14}" y2="${chartBottom + 38}" stroke="${colorHistLabelPeak}" stroke-width="2.5" stroke-linecap="round" />`,
      );
    }
    if (showPercentLabels) {
      elements.push(
        `<text x="${centerX}" y="${y - 10}" text-anchor="middle" font-family="${sansFont}" font-size="19" font-weight="${isPeak ? "800" : "500"}" fill="${isPeak ? colorHistLabelPeak : colorMuted}">${pct}</text>`,
      );
    }
    return elements.join("\n");
  });

  return [
    ...gridLines,
    `<line x1="${chartLeft}" y1="${chartBottom}" x2="${chartLeft + chartWidth}" y2="${chartBottom}" stroke="${colorBorder}" stroke-width="2" />`,
    ...bars,
  ].join("\n");
}

const sourceCredit = "Source: UW-Madison Registrar grade reports";

/**
 * An image cannot carry the page's † link, so its citation is a credit line:
 * which terms the numbers sum and where they come from.
 */
function renderCredit(range: string | undefined): string {
  const text =
    range === undefined ? sourceCredit : `${range} · ${sourceCredit}`;
  return `<text x="64" y="606" font-family="${sansFont}" font-size="17" font-weight="400" fill="${colorMuted}">${escapeXml(text)}</text>`;
}

function renderStatsPanel(grades: Grades, label = "AVERAGE GPA"): string {
  const panel = `<rect x="64" y="336" width="328" height="236" rx="16" fill="${colorTint}" />`;
  if (grades.kind === "none") {
    return [
      panel,
      `<text x="92" y="384" font-family="${sansFont}" font-size="17" font-weight="600" letter-spacing="1.4" fill="${colorMuted}">AVERAGE GPA</text>`,
      `<text x="92" y="468" font-family="${serifFont}" font-size="68" font-weight="700" fill="${colorMuted}">--</text>`,
      `<text x="92" y="514" font-family="${sansFont}" font-size="22" font-weight="400" fill="${colorMuted}">No grades reported</text>`,
    ].join("\n");
  }
  const gpa = gpaOf(grades.counts);
  const total = gradedTotal(grades.counts);
  const gpaText = formatShortGpa(gpa, "en");
  const scaleText = gpaScaleText(gpa);
  const countText = `${formatCount(total, "en")} ${total === 1 ? "grade" : "grades"}`;

  return [
    panel,
    `<text x="92" y="380" font-family="${sansFont}" font-size="17" font-weight="600" letter-spacing="1.4" fill="${colorMuted}">${label}</text>`,
    `<text x="92" y="466" font-family="${serifFont}" font-size="86" font-weight="700" fill="${colorHeading}">${gpaText}</text>`,
    `<text x="92" y="506" font-family="${sansFont}" font-size="22" font-weight="600" fill="${colorMuted}">${escapeXml(scaleText)}</text>`,
    `<text x="92" y="542" font-family="${sansFont}" font-size="22" font-weight="400" fill="${colorMuted}">${escapeXml(countText)}</text>`,
  ].join("\n");
}

function renderTitleBlock(eyebrow: string, title: string): string {
  const lines = wrapLines(title, 34, 2);
  const fontSize = lines.length > 1 ? 48 : 56;
  const lineHeight = lines.length > 1 ? 58 : 64;
  const startY = lines.length > 1 ? 228 : 244;

  const titleElements = lines.map(
    (line, idx) =>
      `<text x="64" y="${startY + idx * lineHeight}" font-family="${serifFont}" font-size="${fontSize}" font-weight="700" fill="${colorHeading}">${escapeXml(line)}</text>`,
  );

  return [
    `<text x="64" y="168" font-family="${sansFont}" font-size="23" font-weight="700" letter-spacing="1.4" fill="${colorAccent}">${escapeXml(eyebrow.toUpperCase())}</text>`,
    ...titleElements,
  ].join("\n");
}

/**
 * Builds the 1200x630 warm-paper almanac Open Graph SVG for a course or
 * subject page, including its real 7-bar A to F grade distribution chart.
 */
export function renderGradeOgSvg(
  input: GradeCardInput,
  gpaLabel = "AVERAGE GPA",
): string {
  const shares =
    input.grades.kind === "graded"
      ? sharesOf(input.grades.counts)
      : gpaGrades.map((grade) => ({ grade, share: 0 }));

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ogCardWidth}" height="${ogCardHeight}" viewBox="0 0 ${ogCardWidth} ${ogCardHeight}">`,
    frameAndHeader("UW-MADISON GRADE DISTRIBUTIONS"),
    renderTitleBlock(input.eyebrow, input.title),
    renderStatsPanel(input.grades, gpaLabel),
    renderBarChart(shares, input.grades.kind === "graded"),
    input.grades.kind === "graded" ? renderCredit(input.range) : "",
    `</svg>`,
  ].join("\n");
}

// Representative distribution used on the generic shortlist OG card when no
// specific courses are passed in the URL.
const genericShortlistShares = [
  { grade: "A", share: 0.42 },
  { grade: "AB", share: 0.24 },
  { grade: "B", share: 0.18 },
  { grade: "BC", share: 0.08 },
  { grade: "C", share: 0.05 },
  { grade: "D", share: 0.02 },
  { grade: "F", share: 0.01 },
] as const;

/**
 * Builds the 1200x630 warm-paper almanac Open Graph SVG for the shortlist page.
 */
export function renderShortlistOgSvg(input: ShortlistCardInput): string {
  if (input.grades.kind === "graded") {
    // The shortlist page shows each course's GPA; this one pools them.
    return renderGradeOgSvg(
      {
        eyebrow: input.eyebrow,
        title: input.title,
        grades: input.grades,
        range: "All terms of these courses",
      },
      "COMBINED GPA",
    );
  }

  const subtitleLines = wrapLines(input.subtitle, 28, 3);
  const subtitleElements = subtitleLines.map(
    (line, idx) =>
      `<text x="92" y="${418 + idx * 34}" font-family="${sansFont}" font-size="24" font-weight="400" fill="${colorMuted}">${escapeXml(line)}</text>`,
  );

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ogCardWidth}" height="${ogCardHeight}" viewBox="0 0 ${ogCardWidth} ${ogCardHeight}">`,
    frameAndHeader("UW-MADISON GRADE DISTRIBUTIONS"),
    renderTitleBlock(input.eyebrow, input.title),
    `<rect x="64" y="336" width="328" height="236" rx="16" fill="${colorTint}" />`,
    `<text x="92" y="380" font-family="${sansFont}" font-size="17" font-weight="600" letter-spacing="1.4" fill="${colorHeading}">SIDE-BY-SIDE</text>`,
    ...subtitleElements,
    renderBarChart(genericShortlistShares, false),
    `</svg>`,
  ].join("\n");
}
