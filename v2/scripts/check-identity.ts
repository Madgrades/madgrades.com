// The identity our automated checks use against a deployed site: the check
// key, sent in the check cookie, so the API counts a check's calls apart
// from the visitors on the same network (docs/TESTING.md, Checks against
// the beta). Every script that loads a deployed site's pages uses it.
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

/** Headers for a `fetch` of a deployed site's page, as a check. */
export function checkHeaders(): Record<string, string> {
  const key = checkKey();
  return key === undefined ? {} : { cookie: `${checkCookie}=${key}` };
}

/** The check cookie for a browser on `baseUrl`, for Playwright's storageState. */
export function checkCookies(baseUrl: string) {
  const key = checkKey();
  const { hostname, protocol } = new URL(baseUrl);
  if (
    key === undefined ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  ) {
    return [];
  }
  return [
    {
      name: checkCookie,
      value: key,
      domain: hostname,
      path: "/",
      expires: -1,
      httpOnly: true,
      secure: protocol === "https:",
      sameSite: "Lax" as const,
    },
  ];
}
