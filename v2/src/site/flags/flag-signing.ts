// Signed values for internal flags: the owner's cookie and the short-lived
// link token that sets it. HMAC-SHA256 with MADGRADES_FLAG_KEY, which only
// the server holds. Plain Node with no Astro imports, so
// scripts/flags-link.ts runs it as is in the site image to make the link.
import { createHmac, timingSafeEqual } from "node:crypto";

/** The owner's signed cookie: which internal flags are on, until when. */
export const ownerCookieName = "mg_flags";

/** How long the owner's cookie lasts before another link is needed. */
export const ownerCookieSeconds = 30 * 24 * 60 * 60;

/** How long a /flags link works, and the most a token may claim. */
export const tokenSeconds = 10 * 60;

/** The least key length the server accepts (astro.config.ts). */
export const minFlagKeyLength = 32;

/**
 * The key, or undefined when it is missing, empty or short (such as an
 * unset compose variable): never one anyone could sign with.
 */
export function usableFlagKey(key: string | undefined): string | undefined {
  return key !== undefined && key.length >= minFlagKeyLength ? key : undefined;
}

// Each signed kind has its own prefix, so a token's signature never passes
// as a cookie's or the other way round.
const cookiePrefix = "mg_flags.v1";
const tokenPrefix = "mg_flags_token.v1";

function sign(key: string, payload: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

function sameSignature(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A verified owner cookie. */
export interface OwnerSession {
  /** Internal flag names the owner turned on (not yet checked against the registry). */
  readonly names: readonly string[];
  /** Unix seconds when it stops working. */
  readonly expires: number;
}

/**
 * The cookie's value: `v1.<expires>.<names joined by _>.<signature>`. Flag
 * names use only lowercase letters, digits and hyphens, so `_` and `.`
 * never appear in one.
 */
export function signOwnerCookie(key: string, session: OwnerSession): string {
  const body = `${String(session.expires)}.${session.names.join("_")}`;
  return `v1.${body}.${sign(key, `${cookiePrefix}.${body}`)}`;
}

/** The session in a cookie, or undefined when forged, garbled or expired. */
export function verifyOwnerCookie(
  key: string,
  value: string,
  nowSeconds: number,
): OwnerSession | undefined {
  const match = /^v1\.(\d{1,12})\.([a-z0-9_-]*)\.([A-Za-z0-9_-]+)$/.exec(value);
  if (match === null) {
    return undefined;
  }
  const [, expiresText = "", namesText = "", signature = ""] = match;
  const body = `${expiresText}.${namesText}`;
  if (!sameSignature(signature, sign(key, `${cookiePrefix}.${body}`))) {
    return undefined;
  }
  const expires = Number(expiresText);
  if (expires <= nowSeconds) {
    return undefined;
  }
  return {
    names: namesText === "" ? [] : namesText.split("_"),
    expires,
  };
}

/** A token for `/flags?token=`, working until `expires` (Unix seconds). */
export function signAccessToken(key: string, expires: number): string {
  const body = String(expires);
  return `${body}.${sign(key, `${tokenPrefix}.${body}`)}`;
}

/**
 * Whether a token is genuine and still working. One that claims to work
 * for longer than `tokenSeconds` from now is refused, so a leaked link is
 * dead within minutes whoever made it.
 */
export function verifyAccessToken(
  key: string,
  token: string,
  nowSeconds: number,
): boolean {
  const match = /^(\d{1,12})\.([A-Za-z0-9_-]+)$/.exec(token);
  if (match === null) {
    return false;
  }
  const [, expiresText = "", signature = ""] = match;
  const expires = Number(expiresText);
  return (
    sameSignature(signature, sign(key, `${tokenPrefix}.${expiresText}`)) &&
    expires > nowSeconds &&
    expires <= nowSeconds + tokenSeconds
  );
}
