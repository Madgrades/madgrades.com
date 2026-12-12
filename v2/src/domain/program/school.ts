/**
 * The schools the Guide abbreviates after a major's name, such as
 * `Biology, BS (L&S)`, in the words a first-year knows.
 */
const schoolNames: Readonly<Record<string, string>> = {
  "(L&S)": "College of Letters & Science",
  "(CALS)": "College of Agricultural and Life Sciences",
};

/**
 * The school a major is offered by, in plain words: the program's own
 * `school` when the data names one, else the one its abbreviated qualifier
 * stands for, else empty.
 */
export function majorSchool(school: string, qualifier: string): string {
  return school !== "" ? school : (schoolNames[qualifier.trim()] ?? "");
}
