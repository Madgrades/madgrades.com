/**
 * The schools the Guide abbreviates after a major's name, such as
 * `Biology, BS (L&S)`, in the words a first-year knows.
 */
const schoolNames: Readonly<Record<string, string>> = {
  "(L&S)": "College of Letters & Science",
  "(CALS)": "College of Agricultural and Life Sciences",
};

/**
 * Where each school's part of a Guide edition starts, from its table of
 * contents, ending at the index. A program printed in that range is the
 * school's. Until the program data names its school (madgrades-extractor#55
 * on its way through course-db and api-v2), this tells apart majors the
 * Guide gives one name, such as the three "Individual Major, BS".
 */
const guideSchools: Readonly<
  Record<
    string,
    {
      readonly starts: readonly {
        readonly page: number;
        readonly school: string;
      }[];
      readonly index: number;
    }
  >
> = {
  "2026-27": {
    starts: [
      { page: 43, school: "College of Agricultural and Life Sciences" },
      { page: 279, school: "College of Engineering" },
      { page: 431, school: "College of Letters & Science" },
      { page: 1536, school: "School of Business" },
      { page: 1658, school: "School of Education" },
      { page: 2007, school: "School of Human Ecology" },
      { page: 2067, school: "School of Nursing" },
      { page: 2089, school: "School of Pharmacy" },
    ],
    index: 2102,
  },
};

/** Where the Guide prints a program: its edition and page. */
export interface GuidePlace {
  readonly academicYear: string;
  readonly page: number | undefined;
}

function schoolAt(place: GuidePlace | undefined): string {
  const edition =
    place === undefined ? undefined : guideSchools[place.academicYear];
  const page = place?.page;
  if (edition === undefined || page === undefined || page >= edition.index) {
    return "";
  }
  return edition.starts.findLast((start) => start.page <= page)?.school ?? "";
}

/**
 * The school a major is offered by, in plain words: the program's own
 * `school` when the data names one, else the one its abbreviated qualifier
 * stands for, else the one whose part of the Guide prints it, else empty.
 */
export function majorSchool(
  school: string,
  qualifier: string,
  place?: GuidePlace,
): string {
  if (school !== "") {
    return school;
  }
  return schoolNames[qualifier.trim()] ?? schoolAt(place);
}

/**
 * A major's name without a school abbreviation the school line spells out:
 * `Biology, BS (L&S)` is `Biology, BS`.
 */
export function majorName(displayName: string, qualifier: string): string {
  const abbreviation = qualifier.trim();
  return abbreviation in schoolNames && displayName.endsWith(abbreviation)
    ? displayName.slice(0, -abbreviation.length).trimEnd()
    : displayName;
}
