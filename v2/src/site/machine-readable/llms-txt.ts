/** api-v2's docs: keys, the gRPC and Connect API, and the MCP server. */
export const apiDocsUrl = "https://api.madgrades.com/docs";

/** The MCP server (streamable HTTP) that api-v2 serves for AI assistants. */
export const mcpUrl = "https://api.madgrades.com/mcp";

/** The MCP server's developer docs: clients, tools and rate limit. */
export const mcpDocsUrl = "https://api.madgrades.com/docs/mcp";

/** Where the grades come from. */
export const gradeReportsUrl = "https://registrar.wisc.edu/grade-reports/";

/** The features llms.txt names once they are on for everyone. */
export interface LaunchedPages {
  readonly majors: boolean;
  readonly requisites: boolean;
  readonly catalogTags: boolean;
}

/**
 * The site's /llms.txt (https://llmstxt.org): what Madgrades is, what its
 * data can and can't say, where each kind of page lives, its markdown
 * pages, the API and MCP server, and how to cite it. English only, like the
 * markdown pages, so it reads the same to every model (docs/DECISIONS.md).
 */
export function llmsTxt(origin: string, launched: LaunchedPages): string {
  const newPages = [
    launched.majors
      ? `- [Majors](${origin}/majors): UW-Madison majors in the newest Undergraduate Guide. A major's page, such as \`${origin}/majors/computer-sciences-bs\`, lists the course groups the Guide prints for it, with grades. It is read automatically and is not official: check the Guide page it links and the student's DARS report. Page only, no markdown.\n`
      : "",
    launched.requisites
      ? `- Requisites page (\`${origin}/courses/{code}/prerequisites\`): the course's requisites from the Guide, and the courses that list it as one. Read automatically, with the Guide's own text beside it. Not every course has one. Page only, no markdown.\n`
      : "",
    launched.catalogTags
      ? `- Courses by what they count for (\`${origin}/search?designation={slug}\`): the courses the Guide gives a breadth, general education or level designation, linked from each course's page.\n`
      : "",
  ].join("");
  return `# Madgrades

> Grade distributions and average GPAs for University of Wisconsin-Madison courses, instructors and subjects, compiled from the UW-Madison Office of the Registrar's public grade distribution reports. Madgrades is an independent, open source project. It is not affiliated with or endorsed by UW-Madison, and it is not an official university record.

What the numbers mean:

- Grades are the A to F letter grades in the registrar's reports. A GPA is their average on the 4-point scale: A 4.0, AB 3.5, B 3.0, BC 2.5, C 2.0, D 1.0, F 0.0. Other grades (pass/fail, incomplete, and so on) are not counted.
- Grades start in Fall 1996 and instructors in 2006. Summer terms and the current term have no grades. A term without grades has no GPA; it is never 0.
- The reports are parsed and matched automatically. Some records have gaps, and courses or instructors can be mismatched. For anything important, check the [registrar's reports](${gradeReportsUrl}).

## Pages

- [Course page](${origin}/courses/{code}): a course's cumulative grade distribution, average GPA, GPA by term and by instructor, and the subjects it is listed under. \`{code}\` is the course's permanent short code, such as \`gxsj\`; a link may add its title after it (\`/courses/gxsj/introduction-to-algorithms\`), and \`/courses/comp-sci-577\` goes to the course listed that way now.
- [Instructor page](${origin}/instructors/{code}): an instructor's grades, GPA over time and the courses they taught. \`{code}\` is their permanent short code.
- [Subject page](${origin}/subjects/{code}): a subject's grades, GPA over time and its courses. \`{code}\` is the registrar's subject code, such as 266 for Computer Sciences.
- [Courses](${origin}/search?query=comp+sci+577): browse courses, one filter at a time (subject, instructor, level or when offered), or search by code, number or title; for example \`?query=chem 103\`.
- [Subjects](${origin}/subjects): all UW-Madison subjects A to Z with grade distribution summaries.
- [Instructors](${origin}/instructors): searchable A to Z directory of UW-Madison instructors.
${newPages}
## Markdown pages

Every course, instructor and subject page has a compact markdown version with its title, listings, grade table, GPA, recent terms and a link to the page. Add \`.md\` to the path, such as \`${origin}/courses/{code}.md\`, or request the page with \`Accept: text/markdown\`.

## API and MCP

- [API docs](${apiDocsUrl}): free API keys for the course, instructor, subject and grade data, over gRPC or Connect (JSON).
- [MCP server](${mcpDocsUrl}): \`${mcpUrl}\` (streamable HTTP) lets AI assistants search courses and read grade summaries; free, no account. Its setup for developers is in the MCP docs.
- [Madgrades in AI assistants](${origin}/ai): step by step setup for students in Claude, ChatGPT, Google Gemini, and Grok.

## Citing

Cite the page's canonical URL on madgrades.com (its \`<link rel="canonical">\`, or the link at the top of a markdown page), and name the source of the data, for example: "Madgrades, COMP SCI 577 grade distribution, https://madgrades.com/courses/{code}, compiled from UW-Madison Office of the Registrar grade reports, accessed 2026-12-08." Don't present the numbers as official UW-Madison figures.

## Optional

- [About Madgrades](${origin}/about): the project, the data and its accuracy.
- [Privacy Policy](${origin}/privacy): what information Madgrades collects and how it is used.
- [Terms of Use](${origin}/terms-of-use): how accurate the data is, how to get a mistake fixed, and the rules for automated use.
- [Source code](https://github.com/Madgrades): the site, API and data tools.
`;
}
