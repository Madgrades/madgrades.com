import { flagNamePattern } from "../../site/flags/flag-registry.ts";

/** One press of a flag row's button: turn this flag on or off. */
export interface FlagChange {
  readonly name: string;
  readonly on: boolean;
}

/** The change a flag row's form posted, or undefined for anything else. */
export function parseFlagChange(form: FormData): FlagChange | undefined {
  const name = form.get("flag");
  const on = form.get("on");
  if (typeof name !== "string" || !flagNamePattern.test(name)) {
    return undefined;
  }
  if (on !== "1" && on !== "0") {
    return undefined;
  }
  return { name, on: on === "1" };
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
