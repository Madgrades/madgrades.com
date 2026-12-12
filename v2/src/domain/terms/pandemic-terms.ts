/**
 * Spring 2020 to Spring 2021, when UW-Madison let students take courses
 * pass/fail and grades were given differently; GPA by term shades them
 * (#722).
 */
export function isPandemicTerm(code: number): boolean {
  return code >= 1204 && code <= 1214;
}
