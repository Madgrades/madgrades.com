// The identity our automated checks use against a deployed site: the
// staging cookie, so the beta serves them instead of sending them to
// madgrades.com, and the check key, sent in the check cookie, so the API
// counts a check's calls apart from the visitors on the same network
// (docs/TESTING.md, Checks against the beta). Every script that loads a
// deployed site's pages uses it.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { checkCookie } from "../src/api/server/check-key.ts";

/** Where agents keep the check key on their machine, mode 600. */
export const checkKeyFile = join(homedir(), ".config/madgrades/check-key");

/** The check key: MADGRADES_CHECK_KEY, or else the key file, if either is set. */
export function checkKey(): string | undefined {
  const fromEnv = process.env.MADGRADES_CHECK_KEY?.trim();
  if (fromEnv !== undefined && fromEnv !== "") {
    return fromEnv;
  }
  return existsSync(checkKeyFile)
    ? readFileSync(checkKeyFile, "utf8").trim() || undefined
    : undefined;
}

/**
 * The cookie that keeps a browser on the beta: without it, the beta's
 * front door sends every request to the same page on madgrades.com.
 * People set it by visiting `https://beta.madgrades.com/?staging=1`.
 */
export const stagingCookie = { name: "mg_staging", value: "1" } as const;

/** The staging cookie alone, for a tool that sends it to every host. */
export const stagingCookieHeader = `${stagingCookie.name}=${stagingCookie.value}`;

/** Headers for a `fetch` of a deployed site's page, as a check. */
export function checkHeaders(): Record<string, string> {
  const key = checkKey();
  return {
    cookie:
      key === undefined
        ? stagingCookieHeader
        : `${stagingCookieHeader}; ${checkCookie}=${key}`,
  };
}

/**
 * The staging cookie and, with a key, the check cookie for a browser on
 * `baseUrl`, for Playwright's storageState. None for a local server.
 */
export function checkCookies(baseUrl: string) {
  const key = checkKey();
  const { hostname, protocol } = new URL(baseUrl);
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return [];
  }
  const cookie = (name: string, value: string) => ({
    name,
    value,
    domain: hostname,
    path: "/",
    expires: -1,
    httpOnly: true,
    secure: protocol === "https:",
    sameSite: "Lax" as const,
  });
  return [
    cookie(stagingCookie.name, stagingCookie.value),
    ...(key === undefined ? [] : [cookie(checkCookie, key)]),
  ];
}
