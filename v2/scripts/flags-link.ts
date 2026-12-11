// Prints a link that turns this browser into the owner's for internal
// feature flags: /flags?token=..., working once, for 10 minutes. It reads
// MADGRADES_FLAG_KEY and SITE_ORIGIN from the environment and never prints
// the key. The site image carries it, so on a host (docs/DEPLOYMENT.md,
// "Feature flags"):
//
//   docker compose exec site /nodejs/bin/node scripts/flags-link.ts
//
// Plain Node with type stripping and no packages, as it runs in the image.
import { rolloutHostname } from "../src/site/rollout.ts";
import {
  signAccessToken,
  tokenSeconds,
} from "../src/site/flags/flag-signing.ts";

const key = process.env["MADGRADES_FLAG_KEY"];
const origin = process.env["SITE_ORIGIN"];
if (key === undefined || key === "" || origin === undefined || origin === "") {
  console.error("flags-link needs MADGRADES_FLAG_KEY and SITE_ORIGIN set");
  process.exit(1);
}
const expires = Math.floor(Date.now() / 1000) + tokenSeconds;
const url = new URL("/flags", origin);
url.searchParams.set("token", signAccessToken(key, expires));
// On madgrades.com the front door serves /flags only to the new variant, so
// the link opts the browser in first (docs/DEPLOYMENT.md, "The v2 rollout").
if (url.hostname === rolloutHostname) {
  url.searchParams.set("variant", "new");
}
console.log(url.toString());
