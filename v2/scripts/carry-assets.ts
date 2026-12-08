// Copies the previous image's `/_astro/` files this build lacks into
// dist/client/_astro, so HTML that Cloudflare cached before a deploy still
// loads its scripts (src/site/carried-assets.ts). Run in the Docker build
// after `npm run build`, with the previous image's dist folder as the one
// argument. Writes dist/asset-ages.tsv for the next build.
import {
  copyFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
  carriedAssetAges,
  formatAssetAges,
  parseAssetAges,
} from "../src/site/carried-assets.ts";

const previousDist = process.argv[2];
if (previousDist === undefined) {
  throw new Error("usage: carry-assets.ts <previous image's dist folder>");
}
const assets = "dist/client/_astro";
const previousAssets = join(previousDist, "client/_astro");
const previousAgesFile = join(previousDist, "asset-ages.tsv");

const built = readdirSync(assets);
const previousFiles = existsSync(previousAssets)
  ? readdirSync(previousAssets)
  : [];
const previousAges = existsSync(previousAgesFile)
  ? parseAssetAges(readFileSync(previousAgesFile, "utf8"))
  : undefined;
const ages = carriedAssetAges(
  built,
  previousFiles,
  previousAges,
  Math.floor(Date.now() / 1000),
);
const own = new Set(built);
const carried = ages.filter((age) => !own.has(age.name));
for (const age of carried) {
  copyFileSync(join(previousAssets, age.name), join(assets, age.name));
}
writeFileSync("dist/asset-ages.tsv", formatAssetAges(ages));
console.log(
  `carried ${String(carried.length)} assets from the previous image, built ${String(built.length)}`,
);
