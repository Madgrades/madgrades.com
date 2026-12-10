/** Maximum number of subject or instructor filter values accepted from a URL. */
export const maxFilterItems = 25;

/** Maximum page number accepted from a URL, bounding offsets and cache keys. */
export const maxPage = 1_000;

const validSubjectCode = /^[A-Za-z0-9_-]{1,20}$/;
const validCourseRef = /^[a-z0-9-]{1,64}$/i;
// eslint-disable-next-line no-control-regex
const controlChars = /[\u0000-\u001f\u007f]/;

/**
 * Reads v1's query strings, which the qs library wrote: arrays as
 * `subjects[0]=266`, `subjects[]=266` or repeated `subjects=266`.
 */
export function listParam(
  params: URLSearchParams,
  name: string,
  limit = maxFilterItems,
): string[] {
  const values: { order: number; value: string }[] = [];
  const indexedRe = new RegExp(`^${name}\\[(\\d+)\\]$`);
  let next = 0;
  for (const [key, value] of params) {
    if (key === name || key === `${name}[]`) {
      values.push({ order: next++, value });
      continue;
    }
    const indexed = indexedRe.exec(key);
    if (indexed?.[1] !== undefined) {
      values.push({ order: Number(indexed[1]) - 1e6, value });
    }
  }
  return [
    ...new Set(values.sort((a, b) => a.order - b.order).map((v) => v.value)),
  ]
    .filter((v) => v !== "")
    .slice(0, limit);
}

/**
 * A registrar subject code, such as `266`, or undefined when malformed.
 */
export function subjectCode(value: string): string | undefined {
  const trimmed = value.trim();
  return validSubjectCode.test(trimmed) ? trimmed : undefined;
}

/** Validated subject codes from a list parameter, capped at `maxFilterItems`. */
export function subjectsParam(
  params: URLSearchParams,
  name = "subjects",
): string[] {
  return [
    ...new Set(
      listParam(params, name, Number.MAX_SAFE_INTEGER)
        .map(subjectCode)
        .filter((code) => code !== undefined),
    ),
  ].slice(0, maxFilterItems);
}

/**
 * An instructor ID as the API names it: ten digits, zero-padded. v1 wrote
 * them without leading zeros (`309711` for `0000309711`), so both read the
 * same; anything else, including all zeros, is no instructor.
 */
export function instructorId(value: string): string | undefined {
  if (!/^\d{1,10}$/.test(value) || /^0+$/.test(value)) {
    return undefined;
  }
  return value.padStart(10, "0");
}

/** The instructor IDs in a list parameter, padded as the API names them. */
export function instructorsParam(
  params: URLSearchParams,
  name: string,
): string[] {
  return [
    ...new Set(
      listParam(params, name, Number.MAX_SAFE_INTEGER)
        .map(instructorId)
        .filter((id) => id !== undefined),
    ),
  ].slice(0, maxFilterItems);
}

/**
 * A course reference from a URL parameter such as `compareWith`: a short
 * course code or UUID (ASCII letters, digits, and hyphens, up to 64 chars),
 * lowercased, or undefined when invalid.
 */
export function courseRefParam(value: string | null): string | undefined {
  if (value === null) {
    return undefined;
  }
  const trimmed = value.trim();
  return validCourseRef.test(trimmed) ? trimmed.toLowerCase() : undefined;
}

/** A positive whole number from the query, bounded by `maxPage`, or 1. */
export function pageParam(params: URLSearchParams, name = "page"): number {
  const value = Number(params.get(name) ?? "");
  return Number.isInteger(value) && value >= 1 ? Math.min(value, maxPage) : 1;
}

/**
 * Normalizes a same-site redirect target (`back` query parameter) to a safe
 * relative path and query string, rejecting protocol-relative, backslash,
 * control-character, and malformed inputs.
 */
export function safeReturnPath(back: string | null): string {
  if (
    back === null ||
    !back.startsWith("/") ||
    back.startsWith("//") ||
    back.includes("\\") ||
    controlChars.test(back)
  ) {
    return "/";
  }
  const base = "https://madgrades.invalid";
  let url: URL;
  try {
    url = new URL(back, base);
  } catch {
    return "/";
  }
  if (
    url.origin !== base ||
    !url.pathname.startsWith("/") ||
    url.pathname.startsWith("//")
  ) {
    return "/";
  }
  return `${url.pathname}${url.search}`;
}

/** One of `allowed`, or undefined; case doesn't matter, as in v1. */
export function choiceParam<T extends string>(
  params: URLSearchParams,
  name: string,
  allowed: readonly T[],
): T | undefined {
  const value = (params.get(name) ?? "").toLowerCase();
  return allowed.find((a) => a === value);
}

/** A query string from entries, leaving out empty values; arrays repeat. */
export function queryString(
  entries: Readonly<
    Record<string, string | number | readonly string[] | undefined>
  >,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value === undefined || value === "") {
      continue;
    }
    if (typeof value === "object") {
      value.forEach((v) => {
        params.append(key, v);
      });
    } else {
      params.set(key, String(value));
    }
  }
  const text = params.toString();
  return text === "" ? "" : `?${text}`;
}
