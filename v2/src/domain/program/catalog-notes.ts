import type { Term } from "../terms/term.ts";

/** A term the Guide names, which may be years past the data's last. */
export type NamedTerm = Pick<Term, "season" | "year">;

/** Whether the Guide says a program stops taking new students. */
export type Admissions =
  /** This edition hasn't been read for notices, so nothing is known. */
  | { readonly kind: "unchecked" }
  /** The edition prints no closing notice for it. */
  | { readonly kind: "no-notice" }
  | {
      readonly kind: "ending";
      /** "no longer admits new students after" this term. */
      readonly lastAdmits: NamedTerm;
      /** "will be discontinued" this term, when the Guide says. */
      readonly discontinued: NamedTerm | undefined;
      /** Slugs of the majors the notice names instead, which may be none. */
      readonly instead: readonly string[];
    };

/** Who the Guide says a program is for, when it isn't for first-years. */
export type EntryLimit = "transfer" | "bachelors-degree" | "registered-nurse";

/** The new name the Guide says a program's degree takes. */
export interface Rename {
  readonly name: string;
  readonly from: NamedTerm;
}

/** What the Guide says about a program beside its requirements. */
export interface CatalogNotes {
  readonly admissions: Admissions;
  /** Whether the Guide says the whole degree is taken online. */
  readonly online: boolean;
  readonly entry: EntryLimit | undefined;
  readonly renamed: Rename | undefined;
  /** Whether the Guide is known to print its own plan by semester. */
  readonly samplePlan: boolean;
}

/**
 * The Guide page another program starts on, where the data prints that
 * program's requirements after this one's. Undefined for the rest.
 */
export function nextProgramPage(
  edition: string,
  slug: string,
): number | undefined {
  return editions[edition]?.nextProgram[slug];
}

/**
 * The sections the Guide prints under "Honors in the major", which the data
 * gives as the major's own. Empty for the rest.
 */
export function honorsSections(
  edition: string,
  slug: string,
): readonly string[] {
  return editions[edition]?.honors[slug] ?? [];
}

/** Majors that still take new students first, each in the order given. */
export function closingLast<T extends { readonly notes: CatalogNotes }>(
  majors: readonly T[],
): readonly T[] {
  const closing = (major: T) => major.notes.admissions.kind === "ending";
  return [
    ...majors.filter((major) => !closing(major)),
    ...majors.filter(closing),
  ];
}

type Season = NamedTerm["season"];
type TermText = `${Capitalize<Season>} ${number}`;

interface EndingRow {
  readonly after: TermText;
  readonly ends?: TermText;
  readonly instead?: readonly string[];
}

interface EditionNotes {
  /** Every major and named option with a closing notice, by slug. */
  readonly ending: Readonly<Record<string, EndingRow>>;
  readonly online: ReadonlySet<string>;
  readonly entry: Readonly<Record<string, EntryLimit>>;
  readonly renamed: Readonly<Record<string, { name: string; from: TermText }>>;
  /** The majors the Guide prints no semester plan of their own for. */
  readonly withoutPlan: ReadonlySet<string>;
  /** See `nextProgramPage`: majors that end where a missed one starts. */
  readonly nextProgram: Readonly<Record<string, number>>;
  /** See `honorsSections`. */
  readonly honors: Readonly<Record<string, readonly string[]>>;
}

const mhrOption = "business-management-and-human-resources";
const mhrEnding: EndingRow = { after: "Summer 2024", ends: "Fall 2028" };

/**
 * What each edition says in its text, which the program data doesn't carry
 * yet: read from the edition's PDF, whose closing notices are all one
 * sentence ("The X no longer admits new students after Y and the program
 * will be discontinued Z"). Keyed by edition, not year, since a year's fall
 * and spring editions differ. An edition that isn't here is "unchecked".
 */
const editions: Readonly<Record<string, EditionNotes>> = {
  "guide-catalog:ay:2026-27:2": {
    ending: {
      "animal-sciences-bs": {
        after: "Spring 2024",
        ends: "Fall 2028",
        instead: ["animal-and-veterinary-biosciences-bs"],
      },
      "dairy-science-bs": {
        after: "Spring 2025",
        ends: "Fall 2029",
        instead: [
          "dairy-and-food-animal-management-bs",
          "animal-and-veterinary-biosciences-bs",
        ],
      },
      "agronomy-bs": {
        after: "Spring 2026",
        ends: "Fall 2030",
        instead: ["plant-science-and-technology-bs", "agroecology-bs"],
      },
      "horticulture-bs": {
        after: "Spring 2026",
        ends: "Fall 2030",
        instead: ["plant-science-and-technology-bs", "agroecology-bs"],
      },
      "soil-science-bs": { after: "Spring 2025", ends: "Fall 2029" },
      "engineering-mechanics-bs": {
        after: "Summer 2027",
        instead: ["aerospace-engineering-bs"],
      },
      "classics-ba": {
        after: "Summer 2024",
        ends: "Fall 2028",
        instead: ["classical-humanities-ba"],
      },
      "classics-bs": {
        after: "Summer 2024",
        ends: "Fall 2028",
        instead: ["classical-humanities-bs"],
      },
      "latin-ba": { after: "Summer 2024", ends: "Fall 2028" },
      "latin-bs": { after: "Summer 2024", ends: "Fall 2028" },
      "applied-social-science-bls": { after: "Spring 2024", ends: "Fall 2032" },
      "biochemistry-ba-l-s": {
        after: "Summer 2026",
        ends: "Fall 2031",
        instead: ["biochemistry-bs-cals"],
      },
      "biochemistry-bs-l-s": {
        after: "Summer 2026",
        ends: "Fall 2031",
        instead: ["biochemistry-bs-cals"],
      },
      "microbiology-ba-l-s": {
        after: "Summer 2023",
        ends: "Fall 2027",
        instead: ["microbiology-bs-cals"],
      },
      "microbiology-bs-l-s": {
        after: "Summer 2023",
        ends: "Fall 2027",
        instead: ["microbiology-bs-cals"],
      },
      // Its notice names a certificate, which has no page here.
      "business-international-business-bba": {
        after: "Summer 2023",
        ends: "Fall 2028",
      },
      "business-management-and-human-resources-bba": {
        after: "Summer 2025",
        ends: "Fall 2029",
        instead: [
          "business-management-bba",
          "business-human-resource-management-bba",
          "business-entrepreneurship-bba",
        ],
      },
      "consumer-finance-and-financial-planning-bs": {
        after: "Spring 2024",
        ends: "Fall 2032",
      },
      "consumer-marketplace-studies-bs": {
        after: "Spring 2024",
        ends: "Fall 2032",
      },
      // Named options, of majors that may stay open.
      "engineering-mechanics-aerospace-engineering-bs": {
        after: "Summer 2027",
      },
      "sociology-concentration-in-analysis-and-research-ba": {
        after: "Summer 2026",
        ends: "Fall 2027",
      },
      "sociology-concentration-in-analysis-and-research-bs": {
        after: "Summer 2026",
        ends: "Fall 2027",
      },
      "music-performance-organ-bm-bm": { after: "Summer 2025" },
      [`${mhrOption}-entrepreneurship-bba`]: mhrEnding,
      [`${mhrOption}-entrepreneurship-human-resources-bba`]: mhrEnding,
      [`${mhrOption}-entrepreneurship-management-bba`]: {
        after: "Summer 2024",
      },
      [`${mhrOption}-human-resources-bba`]: mhrEnding,
      [`${mhrOption}-management-bba`]: mhrEnding,
      [`${mhrOption}-management-human-resources-bba`]: mhrEnding,
      "special-education-early-childhood-special-education-birth-grade-3-bse-bse":
        { after: "Fall 2028", ends: "Fall 2031" },
      "special-education-early-childhood-special-education-special-education-dual-certification-birth-grade-12-bse-bse":
        { after: "Fall 2028", ends: "Fall 2031" },
    },
    online: new Set([
      "applied-social-science-bls",
      "business-administration-human-resources-bba",
      "business-administration-management-bba",
      "business-administration-marketing-bba",
      "consumer-finance-and-financial-planning-bs",
      "consumer-marketplace-studies-bs",
    ]),
    entry: {
      "business-administration-human-resources-bba": "transfer",
      "business-administration-management-bba": "transfer",
      "business-administration-marketing-bba": "transfer",
      "nursing-bsn-accelerated-program": "bachelors-degree",
      "nursing-bsn-collaborative-program": "registered-nurse",
    },
    renamed: {
      "life-sciences-communication-bs": {
        name: "Science Communication BS",
        from: "Fall 2027",
      },
    },
    withoutPlan: new Set([
      // Their plans are under their named options.
      "communication-arts-ba",
      "communication-arts-bs",
      "elementary-education-bse",
      "music-ba",
      "music-bs",
      "special-education-bse",
      // The Guide says there is none, or has no section for one.
      "applied-social-science-bls",
      "business-administration-human-resources-bba",
      "business-administration-management-bba",
      "business-administration-marketing-bba",
      "business-international-business-bba",
      "consumer-finance-and-financial-planning-bs",
      "consumer-marketplace-studies-bs",
      "individual-major-bs",
      "individual-major-bs-3",
      "pharmaceutical-sciences-bs",
    ]),
    nextProgram: {
      // Rehabilitation Psychology, BS.
      "elementary-education-and-special-education-bse": 1956,
      // Applied Mathematics, Engineering, and Physics, BS AMEP.
      "microbiology-bs-l-s": 1232,
    },
    honors: {
      "atmospheric-and-oceanic-sciences-ba": ["REQUIREMENTS"],
      "atmospheric-and-oceanic-sciences-bs": ["REQUIREMENTS"],
      "biochemistry-ba-l-s": ["Math", "Chemistry", "Physics"],
      "biochemistry-bs-cals": ["Math", "Chemistry", "Physics"],
      "biochemistry-bs-l-s": ["Math", "Chemistry", "Physics"],
      "microbiology-bs-cals": ["Math", "Chemistry", "Physics", "Biocore"],
    },
  },
};

const seasons: Readonly<Record<Capitalize<Season>, Season>> = {
  Fall: "fall",
  Spring: "spring",
  Summer: "summer",
};

function termOf(text: TermText): NamedTerm {
  const [season, year] = text.split(" ") as [Capitalize<Season>, string];
  return { season: seasons[season], year: Number(year) };
}

/** What `edition` says about the program `slug`, as far as it was read. */
export function catalogNotes(edition: string, slug: string): CatalogNotes {
  const notes = editions[edition];
  if (notes === undefined) {
    return {
      admissions: { kind: "unchecked" },
      online: false,
      entry: undefined,
      renamed: undefined,
      samplePlan: false,
    };
  }
  const ending = notes.ending[slug];
  const renamed = notes.renamed[slug];
  return {
    admissions:
      ending === undefined
        ? { kind: "no-notice" }
        : {
            kind: "ending",
            lastAdmits: termOf(ending.after),
            discontinued:
              ending.ends === undefined ? undefined : termOf(ending.ends),
            instead: ending.instead ?? [],
          },
    online: notes.online.has(slug),
    entry: notes.entry[slug],
    renamed:
      renamed === undefined
        ? undefined
        : { name: renamed.name, from: termOf(renamed.from) },
    samplePlan: !notes.withoutPlan.has(slug),
  };
}
