import type { EntryLimit } from "../../domain/program/catalog-notes.ts";
import type { MajorSummary } from "../../domain/program/major.ts";
import { t } from "../../i18n/i18n.ts";
import { termName } from "../../i18n/term-name.ts";
import { majorNoteMessages as m } from "./major-note.messages.ts";

/** Who a major is for, in a few words. */
export const entryText = (entry: EntryLimit): string => {
  switch (entry) {
    case "transfer":
      return t(m.transfer);
    case "bachelors-degree":
      return t(m.bachelorsDegree);
    case "registered-nurse":
      return t(m.registeredNurse);
  }
};

/**
 * The muted line under a major's name on a list: its school, then what the
 * Guide says a student should know before picking it, then `page` when the
 * list needs it to tell two majors apart. Undefined with nothing to say.
 */
export function majorNote(
  major: Pick<MajorSummary, "school" | "notes">,
  page?: string,
): string | undefined {
  const { admissions, online, entry, renamed } = major.notes;
  const parts = [
    major.school === "" ? undefined : major.school,
    online ? t(m.online) : undefined,
    entry === undefined ? undefined : entryText(entry),
    admissions.kind === "ending"
      ? t(m.lastAdmits, { term: termName(admissions.lastAdmits) })
      : undefined,
    renamed === undefined
      ? undefined
      : t(m.renamed, { name: renamed.name, term: termName(renamed.from) }),
    page,
  ].filter((part) => part !== undefined);
  return parts.length === 0 ? undefined : parts.join(" · ");
}
