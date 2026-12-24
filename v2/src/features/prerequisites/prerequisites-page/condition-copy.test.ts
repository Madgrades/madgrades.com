import { describe, expect, it } from "vitest";
import type { Condition } from "../../../domain/prerequisites/requirement.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import { conditionCopy } from "./checklist-props.ts";

const standing: Condition = {
  kind: "standing",
  levels: ["junior", "graduate/professional"],
};
const program: Condition = {
  kind: "program",
  verb: "member of",
  names: ["Engineering Guest Students"],
};

describe("conditionCopy", () => {
  it.each([
    [
      "en",
      "Junior or graduate/\u200bprofessional standing",
      "Member of Engineering Guest Students",
    ],
    [
      "es",
      "Nivel de tercer año (junior) o de posgrado o profesional (graduate/\u200bprofessional)",
      "Miembro de Engineering Guest Students",
    ],
    [
      "zh-CN",
      "大三（junior）或研究生或专业学位（graduate/\u200bprofessional）学生身份",
      "属于（member of）Engineering Guest Students",
    ],
  ] as const)("words a standing and a program in %s", (locale, one, two) => {
    withLocale(locale, () => {
      expect(conditionCopy(standing).label).toBe(one);
      expect(conditionCopy(program).label).toBe(two);
    });
  });

  it("names every program, and the general education requirement", () => {
    expect(
      conditionCopy({
        kind: "program",
        verb: "declared in",
        names: ["Dance BS", "Dance BFA"],
      }).label,
    ).toBe("Declared in Dance BS or Dance BFA");
    expect(conditionCopy({ kind: "gen-ed", code: "QR-A" }).label).toContain(
      "Quantitative Reasoning A",
    );
  });

  it("keeps a standing it doesn't know in the Guide's words", () => {
    expect(
      conditionCopy({ kind: "standing", levels: ["postdoctoral"] }).label,
    ).toBe("Postdoctoral standing");
  });
});
