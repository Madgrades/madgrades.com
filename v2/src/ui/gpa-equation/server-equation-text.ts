import { formatCount, formatShortGpa } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import type { GpaEquationText } from "../../domain/grades/gpa-equation.ts";
import { gpaEquationMessages as m } from "./gpa-equation.messages.ts";

/** A server-rendered equation's numbers and label, in the request's locale. */
export const serverEquationText: GpaEquationText = {
  count: formatCount,
  gpa: formatShortGpa,
  label: (spoken) => t(m.aria, { ...spoken }),
};
