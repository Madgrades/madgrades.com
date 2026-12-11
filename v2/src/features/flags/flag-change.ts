import { flagNamePattern } from "../../site/flags/flag-registry.ts";

/** One press of a flag row's button: turn this flag on or off. */
export interface FlagChange {
  readonly name: string;
  readonly on: boolean;
}

/**
 * Why a post to /labs or /flags changed nothing: `malformed` is not a flag
 * form at all (no form body, a missing or bad field), `unknown flag` is a
 * well-formed row naming no flag that page can change.
 */
export type FlagFormRefusal = "malformed" | "unknown flag";

/** A flag row's form read against the flags its page may change. */
export type ParsedFlagChange =
  | { readonly kind: "change"; readonly change: FlagChange }
  | { readonly kind: "refused"; readonly refusal: FlagFormRefusal };

const malformed = { kind: "refused", refusal: "malformed" } as const;

/** The change a flag row's form posted, for one of the `allowed` flags. */
export function parseFlagChange(
  form: FormData,
  allowed: ReadonlySet<string>,
): ParsedFlagChange {
  const name = form.get("flag");
  const on = form.get("on");
  if (typeof name !== "string" || !flagNamePattern.test(name)) {
    return malformed;
  }
  if (on !== "1" && on !== "0") {
    return malformed;
  }
  if (!allowed.has(name)) {
    return { kind: "refused", refusal: "unknown flag" };
  }
  return { kind: "change", change: { name, on: on === "1" } };
}

/**
 * The form a request posted, or undefined when it posted none. The flag
 * forms are plain HTML forms, so anything but a urlencoded body is junk,
 * and `formData()` throws on a body that does not parse as its type.
 */
export async function readPostedForm(
  request: Request,
): Promise<FormData | undefined> {
  const type = request.headers.get("content-type")?.split(";")[0]?.trim();
  if (type?.toLowerCase() !== "application/x-www-form-urlencoded") {
    return undefined;
  }
  try {
    return await request.formData();
  } catch (error) {
    // A broken body is the poster's fault: answer 400, not 500.
    if (error instanceof TypeError) {
      return undefined;
    }
    throw error;
  }
}

/** The answer to a refused flag form: 400 for junk, 422 for a bad flag. */
export function refusedFlagForm(refusal: FlagFormRefusal): Response {
  const [status, text] =
    refusal === "malformed"
      ? [400, "Not a flag form"]
      : [422, "No such flag on this page"];
  return new Response(text, {
    status,
    headers: { "content-type": "text/plain", "cache-control": "no-store" },
  });
}

/**
 * `current` with the change applied, keeping only names `allowed` holds, so
 * a form can never turn on a flag of another stage or one since removed.
 */
export function namesAfter(
  current: readonly string[],
  change: FlagChange,
  allowed: ReadonlySet<string>,
): string[] {
  const names = new Set(current.filter((name) => allowed.has(name)));
  if (change.on && allowed.has(change.name)) {
    names.add(change.name);
  } else {
    names.delete(change.name);
  }
  return [...names].sort();
}
