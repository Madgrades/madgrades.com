// Judges v2's answers against what each v1 URL expects, and writes the
// report. Pure: the caller fetches, these functions only read replies.
import type { Category, Expectation, ParityCase, Target } from "./cases.ts";
import { isException, knownExceptions } from "./cases.ts";

/** One HTTP answer, fetched without following redirects. */
export interface Reply {
  readonly status: number;
  readonly location: string | undefined;
  readonly body: string;
}

export type Verdict =
  { readonly kind: "pass" } | { readonly kind: "fail"; readonly got: string };

/** After the first answer: done, or fetch the redirect's target once. */
export type FirstStep =
  | Verdict
  | { readonly kind: "follow"; readonly url: URL; readonly got: string };

export interface Outcome {
  readonly case: ParityCase;
  readonly verdict: Verdict;
}

// Parameters whose values v1 wrote as numbers without leading zeros.
const numericParams = new Set([
  "instructors",
  "instructorId",
  "course2InstructorId",
]);

/** A list parameter's values, in any form qs or URLSearchParams writes: `a`, `a[]` or `a[0]`. */
export function listValues(params: URLSearchParams, name: string): string[] {
  const indexed = new RegExp(`^${name}\\[\\d*\\]$`);
  const values = [...params]
    .filter(([key]) => key === name || indexed.test(key))
    .map(([, value]) =>
      numericParams.has(name) && /^\d+$/.test(value)
        ? String(Number(value))
        : value,
    );
  return [...new Set(values)].sort();
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  const sortedB = [...new Set(b)].sort();
  return (
    a.length === sortedB.length && a.every((value, i) => value === sortedB[i])
  );
}

/** The course code in `/courses/<code>` or `/courses/<code>/<label>`. */
export function courseCodeOf(pathname: string): string | undefined {
  return /^\/courses\/([^/]+)(?:\/[^/]+)?\/?$/.exec(pathname)?.[1];
}

function landsOn(target: Target, url: URL): boolean {
  switch (target.kind) {
    case "course":
      return courseCodeOf(url.pathname) === target.code;
    case "path":
      return url.pathname === target.path;
  }
}

function decodeEntities(html: string): string {
  return html
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&#x27;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

function missingMentions(mentions: readonly string[], body: string): string[] {
  const text = decodeEntities(body);
  return mentions.filter((mention) => !text.includes(mention));
}

function pageVerdict(
  mentions: readonly string[],
  reply: Reply,
  prefix: string,
): Verdict {
  if (reply.status !== 200) {
    const to = reply.location === undefined ? "" : ` to ${reply.location}`;
    return { kind: "fail", got: `${prefix}${String(reply.status)}${to}` };
  }
  const missing = missingMentions(mentions, reply.body);
  return missing.length === 0
    ? { kind: "pass" }
    : {
        kind: "fail",
        got: `${prefix}200 without ${missing.map((m) => `"${m}"`).join(", ")}`,
      };
}

/** Judges the first answer to a case's URL, asking for one redirect hop when it is one. */
export function judgeFirst(
  base: URL,
  expect: Expectation,
  reply: Reply,
): FirstStep {
  if (expect.kind === "page") {
    return pageVerdict(expect.mentions, reply, "");
  }
  if (
    (reply.status !== 301 && reply.status !== 302) ||
    reply.location === undefined
  ) {
    return { kind: "fail", got: String(reply.status) };
  }
  const url = new URL(reply.location, base);
  const got = `${String(reply.status)} to ${url.pathname}${url.search}`;
  if (url.origin !== base.origin || !landsOn(expect.to, url)) {
    return { kind: "fail", got };
  }
  const wrong = Object.entries(expect.params).filter(
    ([name, values]) => !sameSet(listValues(url.searchParams, name), values),
  );
  if (wrong.length > 0) {
    return {
      kind: "fail",
      got: `${got} (${wrong.map(([name]) => name).join(", ")} not kept)`,
    };
  }
  return { kind: "follow", url, got };
}

/** Judges the redirect target's answer: it must be the page itself. */
export function judgeFinal(
  expect: Expectation,
  got: string,
  reply: Reply,
): Verdict {
  return pageVerdict(expect.mentions, reply, `${got}, then `);
}

function describeTarget(target: Target): string {
  switch (target.kind) {
    case "course":
      return `/courses/${target.code}[/<label>]`;
    case "path":
      return target.path;
  }
}

/** What a case expects, in one line for the report. */
export function describeExpectation(expect: Expectation): string {
  const mentions =
    expect.mentions.length === 0
      ? ""
      : ` showing ${expect.mentions.map((m) => `"${m}"`).join(", ")}`;
  if (expect.kind === "page") {
    return `200${mentions}`;
  }
  const params = Object.entries(expect.params)
    .map(([name, values]) => `${name}=${values.join(",")}`)
    .join("&");
  return `301/302 to ${describeTarget(expect.to)}${params === "" ? "" : `?${params}`}, then 200${mentions}`;
}

function reasonFor(path: string): string {
  const pathname = path.split("?")[0];
  return (
    knownExceptions.find((exception) => exception.path === pathname)?.reason ??
    ""
  );
}

export interface Summary {
  readonly passed: number;
  readonly counted: number;
  readonly report: string;
}

/** Per-category pass counts, the pass rate and every failure; exceptions are listed apart. */
export function summarize(outcomes: readonly Outcome[]): Summary {
  const counted = outcomes.filter((outcome) => !isException(outcome.case.path));
  const exceptions = outcomes.filter((outcome) =>
    isException(outcome.case.path),
  );
  const byCategory = new Map<Category, { passed: number; total: number }>();
  for (const { case: parityCase, verdict } of counted) {
    const tally = byCategory.get(parityCase.category) ?? {
      passed: 0,
      total: 0,
    };
    tally.total += 1;
    tally.passed += verdict.kind === "pass" ? 1 : 0;
    byCategory.set(parityCase.category, tally);
  }
  const passed = counted.filter(
    (outcome) => outcome.verdict.kind === "pass",
  ).length;
  const failures = counted.flatMap(({ case: parityCase, verdict }) =>
    verdict.kind === "fail"
      ? [
          `  ${parityCase.path}\n    got:      ${verdict.got}\n    expected: ${describeExpectation(parityCase.expect)}`,
        ]
      : [],
  );
  const rate = counted.length === 0 ? 100 : (passed / counted.length) * 100;
  const lines = [
    "By category:",
    ...[...byCategory].map(
      ([category, tally]) =>
        `  ${category}: ${String(tally.passed)}/${String(tally.total)}`,
    ),
    `Pass rate: ${rate.toFixed(1)}% (${String(passed)}/${String(counted.length)}), known exceptions not counted`,
    ...(exceptions.length === 0
      ? []
      : [
          "Known exceptions:",
          ...exceptions.map(
            ({ case: parityCase, verdict }) =>
              `  ${parityCase.path} (${verdict.kind === "pass" ? "passes" : `got ${verdict.got}`}): ${reasonFor(parityCase.path)}`,
          ),
        ]),
    ...(failures.length === 0
      ? ["No failures."]
      : [`Failures (${String(failures.length)}):`, ...failures]),
  ];
  return { passed, counted: counted.length, report: lines.join("\n") };
}
