// The GPA equations' rules (domain/grades/gpa-equation.ts). `.math-wrap`
// caps the numerator at the box's width less room for "= 3.09", and its
// groups flow as inline boxes, so the sum wraps between groups on a phone.
import { minifyCss } from "../inline-style/minify-css.ts";

export const gpaEquationCss = minifyCss(`
  .math {
    font-family: var(--font-serif);
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }
  .math-result {
    font-weight: 700;
    color: var(--color-heading);
  }
  .math-block {
    container-type: inline-size;
    overflow-x: auto;
    padding: var(--space-3) var(--space-4);
    font-size: var(--font-size-sm);
    line-height: 1.6;
    background: var(--color-tint);
    border-radius: var(--radius-md);
  }
  .math-wrap {
    display: block;
    width: max-content;
    max-width: calc(100cqi - 4em);
    margin-inline: auto;
    text-align: center;
    text-wrap: balance;
  }
  .math-wrap > mrow,
  .math-inline > mrow {
    display: inline math;
  }
  .math-inline {
    display: inline;
  }
`);
