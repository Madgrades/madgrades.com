import { coursePath } from "../../domain/url/entity-path.ts";

export interface CourseSelectionParams {
  readonly instructorId?: string | undefined;
  readonly termCode?: number | undefined;
}

export interface CompareTargetCourse {
  readonly code: string;
  readonly title: string;
}

export type ComparePickerMode = "add" | "replace-first" | "replace-second";

export const defaultCompareMode: ComparePickerMode = "add";
export const comparePickerTriggerSelector = "[data-compare-picker]";

export function parseCompareMode(raw: string | undefined): ComparePickerMode {
  if (raw === "replace-first" || raw === "replace-second") {
    return raw;
  }
  return defaultCompareMode;
}

export function formatGradeLabel(template: string, grade: string): string {
  return template.replace("{grade}", grade);
}

function appendSelection(
  params: URLSearchParams,
  selection: CourseSelectionParams | undefined,
  prefix: "" | "course2",
): void {
  if (selection === undefined) {
    return;
  }
  const instructorKey =
    prefix === "" ? "instructorId" : `${prefix}InstructorId`;
  const termKey = prefix === "" ? "termCode" : `${prefix}TermCode`;
  if (selection.instructorId !== undefined && selection.instructorId !== "") {
    params.set(instructorKey, selection.instructorId);
  }
  if (selection.termCode !== undefined && selection.termCode > 0) {
    params.set(termKey, String(selection.termCode));
  }
}

/**
 * Builds the canonical comparison URL for two courses and their optional
 * instructor/term selections.
 */
export function buildCompareUrl(
  first: CompareTargetCourse,
  secondCode: string,
  firstSelection?: CourseSelectionParams,
  secondSelection?: CourseSelectionParams,
): string {
  const params = new URLSearchParams();
  appendSelection(params, firstSelection, "");
  params.set("compareWith", secondCode);
  appendSelection(params, secondSelection, "course2");
  return `${coursePath(first)}?${params.toString()}`;
}

/**
 * Builds the destination URL when a user picks `picked` inside the comparison
 * search picker, preserving the untouched course's active filters.
 */
export function buildPickerDestinationUrl(options: {
  readonly mode: ComparePickerMode;
  readonly picked: CompareTargetCourse;
  readonly firstCourse: CompareTargetCourse;
  readonly secondCode?: string | undefined;
  readonly firstSelection?: CourseSelectionParams | undefined;
  readonly secondSelection?: CourseSelectionParams | undefined;
}): string {
  if (options.mode === "replace-first" && options.secondCode !== undefined) {
    return buildCompareUrl(
      options.picked,
      options.secondCode,
      undefined,
      options.secondSelection,
    );
  }
  return buildCompareUrl(
    options.firstCourse,
    options.picked.code,
    options.firstSelection,
    undefined,
  );
}

/**
 * Swaps the two compared courses and swaps their respective filters.
 */
export function buildSwapCompareUrl(
  first: CompareTargetCourse,
  second: CompareTargetCourse,
  firstSelection?: CourseSelectionParams,
  secondSelection?: CourseSelectionParams,
): string {
  return buildCompareUrl(second, first.code, secondSelection, firstSelection);
}
