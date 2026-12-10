/** Whether a configured site origin uses HTTPS. */
export function isHttpsOrigin(origin: string): boolean {
  try {
    return new URL(origin).protocol === "https:";
  } catch {
    return false;
  }
}

export interface CookieOptions {
  readonly name: string;
  readonly value: string;
  readonly maxAge: number;
  readonly httpOnly: boolean;
  readonly secure: boolean;
}

/** Formats a first-party preference cookie with `Path=/` and `SameSite=Lax`. */
export function formatPreferenceCookie(options: CookieOptions): string {
  const parts = [
    `${options.name}=${options.value}`,
    "Path=/",
    `Max-Age=${String(options.maxAge)}`,
    "SameSite=Lax",
  ];
  if (options.httpOnly) {
    parts.push("HttpOnly");
  }
  if (options.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}
