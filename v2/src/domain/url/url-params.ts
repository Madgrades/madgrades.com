/**
 * Reads v1's query strings, which the qs library wrote: arrays as
 * `subjects[0]=266`, `subjects[]=266` or repeated `subjects=266`.
 */
export function listParam(params: URLSearchParams, name: string): string[] {
  const values: { order: number; value: string }[] = [];
  let next = 0;
  for (const [key, value] of params) {
    if (key === name || key === `${name}[]`) {
      values.push({ order: next++, value });
      continue;
    }
    const indexed = new RegExp(`^${name}\\[(\\d+)\\]$`).exec(key);
    if (indexed?.[1] !== undefined) {
      values.push({ order: Number(indexed[1]) - 1e6, value });
    }
  }
  return [
    ...new Set(values.sort((a, b) => a.order - b.order).map((v) => v.value)),
  ].filter((v) => v !== "");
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
      listParam(params, name)
        .map(instructorId)
        .filter((id) => id !== undefined),
    ),
  ];
}

/** A positive whole number from the query, or the fallback. */
export function pageParam(params: URLSearchParams, name = "page"): number {
  const value = Number(params.get(name) ?? "");
  return Number.isInteger(value) && value >= 1 ? value : 1;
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
