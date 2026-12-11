import type { AstroCookies, AstroCookieSetOptions } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import { isHttpsOrigin } from "../../site/cookie.ts";
import {
  formatLabsCookie,
  labsCookieName,
  labsCookieSeconds,
  parseLabsCookie,
} from "../../site/flags/flag-evaluation.ts";
import { flagRegistry } from "../../site/flags/flag-registry.ts";
import { flagSettings } from "../../site/flags/flag-settings.ts";
import {
  ownerCookieName,
  ownerCookieSeconds,
  signOwnerCookie,
  type OwnerSession,
} from "../../site/flags/flag-signing.ts";
import { namesAfter, parseFlagChange } from "./flag-change.ts";
import { usedTokens } from "./flags-page/owner-access.ts";

// The forms on /labs and /flags, and the owner's link, write the two flag
// cookies here. Both are HttpOnly: only the server reads them.

function cookieOptions(maxAge: number): AstroCookieSetOptions {
  return {
    path: "/",
    maxAge,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsOrigin(SITE_ORIGIN),
  };
}

function namesInStage(kind: "labs" | "internal"): ReadonlySet<string> {
  return new Set(
    flagRegistry.flatMap((flag) =>
      flag.stage.kind === kind ? [flag.name] : [],
    ),
  );
}

function nowSeconds(now: Date): number {
  return Math.floor(now.getTime() / 1000);
}

/** Applies a /labs row's form to the visitor's labs cookie. */
export async function saveLabsChange(
  request: Request,
  cookies: AstroCookies,
): Promise<void> {
  const change = parseFlagChange(await request.formData());
  if (change === undefined) {
    return;
  }
  const names = namesAfter(
    parseLabsCookie(cookies.get(labsCookieName)?.value),
    change,
    namesInStage("labs"),
  );
  if (names.length === 0) {
    cookies.delete(labsCookieName, { path: "/" });
  } else {
    cookies.set(
      labsCookieName,
      formatLabsCookie(names),
      cookieOptions(labsCookieSeconds),
    );
  }
}

/**
 * Redeems a /flags link: a genuine token, unused on this server, gives this
 * browser the owner's cookie for 30 days, keeping the flags it had on.
 * False for anything else, which the route answers with 404.
 */
export function redeemOwnerLink(
  token: string,
  cookies: AstroCookies,
  owner: OwnerSession | undefined,
  now: Date,
): boolean {
  const key = flagSettings.key;
  if (key === undefined || !usedTokens.redeem(key, token, nowSeconds(now))) {
    return false;
  }
  const expires = nowSeconds(now) + ownerCookieSeconds;
  cookies.set(
    ownerCookieName,
    signOwnerCookie(key, { names: owner?.names ?? [], expires }),
    cookieOptions(ownerCookieSeconds),
  );
  return true;
}

/**
 * Applies a /flags form: a row turns one internal flag on or off, keeping
 * the cookie's expiry; "forget" removes the cookie.
 */
export async function saveOwnerChange(
  request: Request,
  cookies: AstroCookies,
  owner: OwnerSession,
  now: Date,
): Promise<void> {
  const key = flagSettings.key;
  const form = await request.formData();
  if (key === undefined || form.get("forget") === "1") {
    cookies.delete(ownerCookieName, { path: "/" });
    return;
  }
  const change = parseFlagChange(form);
  if (change === undefined) {
    return;
  }
  const names = namesAfter(owner.names, change, namesInStage("internal"));
  cookies.set(
    ownerCookieName,
    signOwnerCookie(key, { names, expires: owner.expires }),
    cookieOptions(owner.expires - nowSeconds(now)),
  );
}
