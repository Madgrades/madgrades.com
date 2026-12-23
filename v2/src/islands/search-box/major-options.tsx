import type { MajorSummary } from "../../domain/program/major.ts";
import { majorPath } from "../../domain/url/entity-path.ts";

/** The text of the majors group, translated on the server. */
export interface MajorLabels {
  /** The group's heading. */
  readonly majors: string;
}

interface Props {
  /** The listbox's id prefix: each option's id is `${id}-option-${index}`. */
  readonly id: string;
  readonly majors: readonly MajorSummary[];
  /** The first option's index in the whole list, for ids and the arrows. */
  readonly start: number;
  readonly active: number;
  readonly labels: MajorLabels;
  readonly hover: (index: number) => (event: PointerEvent) => void;
}

/**
 * The search box's group of majors (Labs, `majors`): one option per major,
 * its name and degree as the Guide prints them over the school that offers
 * it, opening its page. The school tells apart majors with the same name,
 * such as the two Biology, BS. Names are the Guide's English, so they're
 * marked `lang="en"`. Options follow the other groups' listbox pattern.
 */
export function MajorOptions(props: Props) {
  const { id, majors, start, active, labels, hover } = props;
  return (
    <div role="group" aria-labelledby={`${id}-majors`}>
      <div id={`${id}-majors`} className="search-box-group" role="presentation">
        {labels.majors}
      </div>
      {majors.map((major, index) => {
        const at = start + index;
        return (
          <a
            key={major.slug}
            id={`${id}-option-${String(at)}`}
            role="option"
            aria-selected={at === active}
            tabIndex={-1}
            lang="en"
            className="search-box-option search-box-option-major"
            href={majorPath(major.slug)}
            onPointerMove={hover(at)}
          >
            <span className="search-box-option-main">
              <span className="search-box-title">{major.name}</span>{" "}
              {major.school !== "" && (
                <span className="search-box-level">{major.school}</span>
              )}
            </span>
          </a>
        );
      })}
    </div>
  );
}
