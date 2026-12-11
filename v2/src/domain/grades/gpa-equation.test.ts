import { describe, expect, it } from "vitest";
import { gpaEquationHtml, type GpaEquationText } from "./gpa-equation.ts";
import { buildGpaMath } from "./gpa-math.ts";

const counts = { A: 1200, AB: 3, B: 0, BC: 0, C: 0, D: 0, F: 1 };
const text: GpaEquationText = {
  count: (value) => value.toLocaleString("en-US"),
  gpa: (value) => value.toFixed(2),
  label: ({ terms, total, gpa }) => `(${terms}) / ${total} = ${gpa}`,
};

describe("gpaEquationHtml", () => {
  it("sets a full GPA sum as a displayed fraction with its result", () => {
    const html = gpaEquationHtml(buildGpaMath(counts), "block", text);
    expect(html).toMatch(
      /^<div class="math-block"><math display="block" class="math" aria-label="[^"]+"><mfrac><mrow class="math-wrap">/,
    );
    expect(html).toContain(
      "<mrow><mn>1,200</mn><mo>×</mo><mn>4.0</mn><mo>+</mo></mrow><mrow><mn>3</mn><mo>×</mo><mn>3.5</mn><mo>+</mo></mrow>",
    );
    expect(html).toContain(
      '<mrow><mn>1</mn><mo>×</mo><mn>0</mn></mrow></mrow><mn>1,204</mn></mfrac><mrow><mo>=</mo><mn class="math-result">4.00</mn></mrow></math></div>',
    );
  });

  it("sets an inline equation on one line that wraps between its terms", () => {
    const html = gpaEquationHtml(buildGpaMath(counts), "inline", text);
    expect(html).toMatch(/^<math class="math math-inline" aria-label=/);
    expect(html).not.toContain("<mfrac>");
    expect(html).toContain(
      "<mrow><mo>(</mo><mn>1,200</mn><mo>×</mo><mn>4.0</mn><mo>+</mo></mrow>",
    );
    expect(html).toContain(
      "<mrow><mn>1</mn><mo>×</mo><mn>0</mn><mo>)</mo></mrow><mrow><mo>/</mo><mn>1,204</mn></mrow>",
    );
  });

  it("describes the equation for screen readers in the caller's words", () => {
    const html = gpaEquationHtml(buildGpaMath(counts), "inline", text);
    expect(html).toContain(
      'aria-label="(1,200 × 4.0 + 3 × 3.5 + 0 × 3.0 + 0 × 2.5 + 0 × 2.0 + 0 × 1.0 + 1 × 0) / 1,204 = 4.00"',
    );
  });

  it("escapes the label", () => {
    const html = gpaEquationHtml(buildGpaMath(counts), "block", {
      ...text,
      label: () => 'say "<this>"',
    });
    expect(html).toContain('aria-label="say &quot;&lt;this&gt;&quot;"');
  });
});
