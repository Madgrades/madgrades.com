import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";

/**
 * Rows folded under one line, as a `<details>`: every row is in the page's
 * HTML, so they open without JavaScript and for print, and focus stays on
 * the line that opened them. A fold hiding something checked opens itself,
 * so a "Done" always has its checked row in view; it never closes itself.
 */
export function Fold({
  className,
  summary,
  holdsCheck,
  children,
}: {
  readonly className: string;
  readonly summary: ComponentChildren;
  readonly holdsCheck: boolean;
  readonly children: ComponentChildren;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (holdsCheck) {
      // eslint-disable-next-line lingui/no-unlocalized-strings
      details.current?.setAttribute("open", "");
    }
  }, [holdsCheck]);
  return (
    <details
      className={className}
      ref={details}
      data-print-expand
      data-prereq-fold
    >
      {summary}
      {children}
    </details>
  );
}

/** The rest of a list: "Show 4 more", then "Show fewer" while open. */
export function MoreFold({
  more,
  fewer,
  holdsCheck,
  children,
}: {
  readonly more: string;
  readonly fewer: string;
  readonly holdsCheck: boolean;
  readonly children: ComponentChildren;
}) {
  return (
    <Fold
      className="pq-more"
      holdsCheck={holdsCheck}
      summary={
        <summary data-print-hide>
          <span className="button pq-more-closed">{more}</span>
          <span className="button pq-more-open">{fewer}</span>
        </summary>
      }
    >
      {children}
    </Fold>
  );
}
