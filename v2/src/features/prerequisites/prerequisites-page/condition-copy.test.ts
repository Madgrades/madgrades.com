import { describe, expect, it } from "vitest";
import type { Condition } from "../../../domain/prerequisites/requirement.ts";
import { standingCondition } from "../../../domain/prerequisites/standing.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import { conditionCopy } from "./checklist-props.ts";

const standing: Condition = {
  kind: "standing",
  levels: ["graduate/professional", "special student"],
  reach: "as-named",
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
      "Graduate/\u200bprofessional or special student standing",
      "Member of Engineering Guest Students",
    ],
    [
      "es",
      "Nivel de posgrado o profesional (graduate/\u200bprofessional) o de estudiante especial (special student)",
      "Miembro de Engineering Guest Students",
    ],
    [
      "zh-CN",
      "研究生或专业学位（graduate/\u200bprofessional）或非学位（special student）学生身份",
      "属于（member of）Engineering Guest Students",
    ],
  ] as const)("words a standing and a program in %s", (locale, one, two) => {
    withLocale(locale, () => {
      expect(conditionCopy(standing).label).toBe(one);
      expect(conditionCopy(program).label).toBe(two);
    });
  });

  it.each([
    ["en", "Sophomore standing or higher", "Junior or senior standing only"],
    [
      "es",
      "Nivel de segundo año (sophomore) o superior",
      "Solo nivel de tercer año (junior) o de cuarto año (senior)",
    ],
    [
      "zh-CN",
      "大二（sophomore）及以上学生身份",
      "仅限大三（junior）或大四（senior）学生身份",
    ],
  ] as const)("says who a standing takes in %s", (locale, minimum, only) => {
    withLocale(locale, () => {
      const label = (...args: Parameters<typeof standingCondition>) =>
        conditionCopy(standingCondition(...args).condition).label;
      expect(label(["sophomore"], false)).toBe(minimum);
      expect(label(["junior", "senior"], true)).toBe(only);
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
      conditionCopy(standingCondition(["postdoctoral"], false).condition).label,
    ).toBe("Postdoctoral standing");
  });
});
