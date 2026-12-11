// The one way the site shows a GPA calculation: native MathML, the same
// typeset style wherever a calculation appears (docs/DESIGN.md, Formulas).
// It lives in the domain so server components and the shortlist island
// render the same markup; it is one string so a list of 60 terms stays one
// render chunk (docs/PERFORMANCE.md). Its CSS is ui/gpa-equation.
import type { GpaMathBreakdown } from "./gpa-math.ts";

/**
 * `"block"`: a displayed fraction, for a footnote's full GPA sum.
 * `"inline"`: `(… ) / n = gpa` that flows with the text around it, for a
 * list row or a sentence.
 */
export type GpaEquationLayout = "block" | "inline";

/** The parts of an equation's screen-reader description. */
export interface GpaEquationSpoken {
  /** The numerator, such as `12 × 4.0 + 3 × 3.5`. */
  readonly terms: string;
  readonly total: string;
  readonly gpa: string;
}

/** How the caller formats numbers and words the description, in its locale. */
export interface GpaEquationText {
  readonly count: (value: number) => string;
  readonly gpa: (value: number) => string;
  /** The accessible name, from ui/gpa-equation's `gpaEquationMessages.aria`. */
  readonly label: (spoken: GpaEquationSpoken) => string;
}

const escapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

function escape(text: string): string {
  return text.replace(/[&<>"]/g, (char) => escapes[char] ?? char);
}

/**
 * A GPA's weighted calculation from its A to F counts, as MathML HTML. Each
 * `count × weight +` is its own group, and ui/gpa-equation's CSS lets a line
 * break only between groups, so a long sum wraps on a phone instead of
 * running off the screen.
 */
export function gpaEquationHtml(
  breakdown: GpaMathBreakdown,
  layout: GpaEquationLayout,
  text: GpaEquationText,
): string {
  const inline = layout === "inline";
  const last = breakdown.terms.length - 1;
  // Each group ends in its +, so a wrapped line ends in + as in print, and
  // a trailing + is set as infix, with its spacing.
  const groups = breakdown.terms
    .map((term, index) => {
      const open = inline && index === 0 ? "<mo>(</mo>" : "";
      const end = index < last ? "<mo>+</mo>" : inline ? "<mo>)</mo>" : "";
      return `<mrow>${open}<mn>${escape(text.count(term.count))}</mn><mo>×</mo><mn>${term.weightLabel}</mn>${end}</mrow>`;
    })
    .join("");
  const total = escape(text.count(breakdown.totalGraded));
  const gpa = escape(text.gpa(breakdown.gpa));
  const label = escape(
    text.label({
      terms: breakdown.terms
        .map((term) => `${text.count(term.count)} × ${term.weightLabel}`)
        .join(" + "),
      total: text.count(breakdown.totalGraded),
      gpa: text.gpa(breakdown.gpa),
    }),
  );
  const result = `<mrow><mo>=</mo><mn class="math-result">${gpa}</mn></mrow>`;
  return inline
    ? `<math class="math math-inline" aria-label="${label}">${groups}<mrow><mo>/</mo><mn>${total}</mn></mrow>${result}</math>`
    : `<div class="math-block"><math display="block" class="math" aria-label="${label}"><mfrac><mrow class="math-wrap">${groups}</mrow><mn>${total}</mn></mfrac>${result}</math></div>`;
}
