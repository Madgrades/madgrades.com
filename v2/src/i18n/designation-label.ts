import type { DesignationTexts } from "../domain/course/course-tags.ts";
import { designationLabelMessages as m } from "./designation-label.messages.ts";
import { t } from "./i18n.ts";

/**
 * The plain words for Course Designations in the request's language, for
 * `designationLabel`; an island gets them as props, so it ships no catalog.
 */
export function designationTexts(): DesignationTexts {
  return {
    genEd: t(m.genEd),
    breadth: t(m.breadth),
    level: t(m.level),
    lsCredit: t(m.lsCredit),
    communication: t(m.communication),
    quantitativeReasoning: t(m.quantitativeReasoning),
    ethnicStudies: t(m.ethnicStudies),
    language: t(m.language),
    honors: t(m.honors),
    graduate: t(m.graduate),
    workplace: t(m.workplace),
    lsCreditValue: t(m.lsCreditValue),
  };
}
