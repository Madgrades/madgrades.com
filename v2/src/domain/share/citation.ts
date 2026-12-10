/**
 * Pure APA (7th ed.) and BibTeX citation formatters for Madgrades entity pages.
 *
 * Every citation credits both Madgrades and the University of Wisconsin-Madison
 * Office of the Registrar, and embeds the exact page URL and access date.
 */

export type CitationTarget =
  | {
      readonly kind: "course";
      readonly title: string;
      /** Primary catalog listing, e.g. "COMP SCI 577". */
      readonly listing?: string | undefined;
    }
  | {
      readonly kind: "subject";
      readonly name: string;
      /** Subject abbreviation, e.g. "COMP SCI". */
      readonly abbreviation?: string | undefined;
    }
  | {
      readonly kind: "instructor";
      readonly name: string;
    }
  | {
      readonly kind: "semester";
      /** Display label for the term, e.g. "Spring 2026". */
      readonly term: string;
    };

export interface CitationInput {
  readonly target: CitationTarget;
  readonly url: string;
  readonly accessedAt: Date;
}

export interface FormattedCitations {
  readonly apa: string;
  readonly bibtex: string;
  readonly key: string;
}

const englishMonths = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const registrarSource =
  "University of Wisconsin-Madison Office of the Registrar";

function cleanText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function formatApaDate(date: Date): string {
  const month = englishMonths[date.getUTCMonth()] ?? "January";
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  return `${month} ${String(day)}, ${String(year)}`;
}

function formatIsoDate(date: Date): string {
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeBibtexText(value: string): string {
  return value
    .replaceAll("\\", "\\textbackslash{}")
    .replaceAll("{", "\\{")
    .replaceAll("}", "\\}")
    .replaceAll("%", "\\%")
    .replaceAll("&", "\\&")
    .replaceAll("#", "\\#")
    .replaceAll("_", "\\_")
    .replaceAll("^", "\\textasciicircum{}")
    .replaceAll("~", "\\textasciitilde{}");
}

function escapeBibtexUrl(url: string): string {
  return url.trim().replaceAll("{", "%7B").replaceAll("}", "%7D");
}

function slugPart(value: string): string {
  const ascii = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return ascii === "" ? "page" : ascii.slice(0, 32).replace(/_+$/g, "");
}

function describeTarget(target: CitationTarget): {
  readonly apaTitle: string;
  readonly bibTitle: string;
  readonly keyBase: string;
} {
  switch (target.kind) {
    case "course": {
      const title = cleanText(target.title);
      const listing =
        target.listing === undefined ? "" : cleanText(target.listing);
      const label =
        listing !== "" &&
        !title.toLowerCase().startsWith(listing.toLowerCase())
          ? `${listing}: ${title}`
          : title || listing;
      return {
        apaTitle: `${label} grade distributions [Data set]`,
        bibTitle: `${label} Grade Distributions`,
        keyBase: listing !== "" ? listing : title,
      };
    }
    case "subject": {
      const name = cleanText(target.name);
      const abbr =
        target.abbreviation === undefined ? "" : cleanText(target.abbreviation);
      const label =
        abbr !== "" && !name.toLowerCase().includes(abbr.toLowerCase())
          ? `${name} (${abbr})`
          : name || abbr;
      return {
        apaTitle: `${label} grade distributions [Data set]`,
        bibTitle: `${label} Grade Distributions`,
        keyBase: abbr !== "" ? abbr : name,
      };
    }
    case "instructor": {
      const name = cleanText(target.name);
      return {
        apaTitle: `${name} grade distributions [Data set]`,
        bibTitle: `${name} Grade Distributions`,
        keyBase: name,
      };
    }
    case "semester": {
      const term = cleanText(target.term);
      return {
        apaTitle: `${term} grade distributions [Data set]`,
        bibTitle: `${term} Grade Distributions`,
        keyBase: term,
      };
    }
  }
}

/** Formats APA (7th ed.) and BibTeX citations for a Madgrades entity page. */
export function formatCitations(input: CitationInput): FormattedCitations {
  const url = input.url.trim();
  const year = String(input.accessedAt.getUTCFullYear());
  const apaDate = formatApaDate(input.accessedAt);
  const isoDate = formatIsoDate(input.accessedAt);
  const { apaTitle, bibTitle, keyBase } = describeTarget(input.target);
  const key = `madgrades_${slugPart(keyBase)}_${year}`;

  const apa = `Madgrades. (n.d.). ${apaTitle}. Madgrades, based on ${registrarSource} grade distribution reports. Retrieved ${apaDate}, from ${url}`;

  const bibtex = [
    `@misc{${key},`,
    `  author = {{Madgrades} and {${registrarSource}}},`,
    `  title = {{${escapeBibtexText(bibTitle)}}},`,
    `  year = {${year}},`,
    `  howpublished = {\\url{${escapeBibtexUrl(url)}}},`,
    `  note = {Accessed: ${isoDate}. Data sourced from ${registrarSource} grade distribution reports.}`,
    `}`,
  ].join("\n");

  return { apa, bibtex, key };
}
