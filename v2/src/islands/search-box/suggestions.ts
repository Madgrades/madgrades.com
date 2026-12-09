import type {
  CourseSuggestion,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";

/** The search box's suggestions for what was typed. */
export type Suggestions =
  | { readonly kind: "closed" }
  | { readonly kind: "loading"; readonly query: string }
  | {
      readonly kind: "ready";
      readonly query: string;
      readonly courses: readonly CourseSuggestion[];
      readonly subjects: readonly Subject[];
      readonly instructors: readonly Instructor[];
    }
  | { readonly kind: "failed"; readonly query: string };

/** How many subjects and instructors the box suggests beside courses. */
export const entitySuggestionCount = 3;

/**
 * With subjects or instructors to show too, fewer courses, so every group
 * fits the list without scrolling far.
 */
export function courseSuggestionCount(others: number, courses: number): number {
  return others > 0 ? Math.min(courses, 5) : courses;
}

/** The course's subjects and number, such as "COMP SCI 577". */
export function courseCode(
  course: Pick<CourseSuggestion, "codes" | "subjectCodes" | "number">,
  abbreviations: Readonly<Record<string, string>>,
): string {
  if (course.codes !== undefined && course.codes.length > 0) {
    return course.codes.join(", ");
  }
  const subjects = course.subjectCodes.map(
    (code) => abbreviations[code] ?? code,
  );
  return subjects.map((s) => `${s} ${course.number}`).join(", ");
}

/** Quick course suggestions shown when tapping the mobile hero search box. */
export const quickPickQueries = [
  "COMP SCI 300",
  "PSYCH 202",
  "CHEM 103",
  "MATH 340",
] as const;

/** Substitutes a formatted count into a server-translated template string. */
export function fillCount(template: string, count: string): string {
  return template.replace("{count}", count);
}

/** Keeps the mobile focused search overlay sized to the visual viewport above any keyboard. */
export function bindMobileSearchViewport(
  form: HTMLFormElement,
  onOutsidePointer: () => void,
): () => void {
  const heightVar = "--search-vv-height";
  const lockClass = "search-focus-lock";
  const mq =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(max-width: 767px)")
      : undefined;
  const apply = () => {
    if (mq !== undefined && !mq.matches) {
      form.style.removeProperty(heightVar);
      document.documentElement.classList.remove(lockClass);
      return;
    }
    document.documentElement.classList.add(lockClass);
    const height = window.visualViewport?.height ?? window.innerHeight;
    form.style.setProperty(heightVar, `${String(Math.round(height))}px`);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (event.target instanceof Node && !form.contains(event.target)) {
      onOutsidePointer();
    }
  };
  apply();
  window.visualViewport?.addEventListener("resize", apply);
  window.visualViewport?.addEventListener("scroll", apply);
  mq?.addEventListener("change", apply);
  document.addEventListener("pointerdown", onPointerDown);
  return () => {
    window.visualViewport?.removeEventListener("resize", apply);
    window.visualViewport?.removeEventListener("scroll", apply);
    mq?.removeEventListener("change", apply);
    document.removeEventListener("pointerdown", onPointerDown);
    form.style.removeProperty(heightVar);
    document.documentElement.classList.remove(lockClass);
  };
}

/** The option a key press moves to, wrapping around; -1 is the input. */
export function moveActive(
  active: number,
  count: number,
  key: "ArrowDown" | "ArrowUp",
): number {
  if (count === 0) {
    return -1;
  }
  if (key === "ArrowDown") {
    return active + 1 >= count ? -1 : active + 1;
  }
  return active <= -1 ? count - 1 : active - 1;
}
