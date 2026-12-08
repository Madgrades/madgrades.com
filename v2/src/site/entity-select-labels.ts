import { t } from "../i18n/i18n.ts";
import type { EntitySelectLabels } from "../islands/entity-select/entity-select.tsx";
import { entitySelectMessages as m } from "../islands/entity-select/entity-select.messages.ts";

/** The entity select's text, translated on the server for the island. */
export function entitySelectLabels(
  kind: "subject" | "instructor",
  label: string,
): EntitySelectLabels {
  return {
    label,
    placeholder: t(
      kind === "subject" ? m.subjectsPlaceholder : m.instructorsPlaceholder,
    ),
    // The island fills in the name; Lingui keeps the placeholder as written.
    remove: t(m.remove, { name: "{name}" }),
    noResults: t(m.noResults),
    startTyping: t(m.startTyping),
    unavailable: t(m.unavailable),
  };
}
