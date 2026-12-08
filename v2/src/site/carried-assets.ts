/**
 * Which fingerprinted assets a new image keeps from the one before it.
 * Cloudflare may serve HTML rendered by the previous deploy for up to 6
 * minutes after a deploy (s-maxage plus stale-while-revalidate), and that
 * HTML names the previous build's `/_astro/` files, so each image carries
 * the previous image's files forward for a week. The ages file records when
 * each file was first built, so files from older builds drop out.
 */

/** One `/_astro/` file and when a build first produced it (Unix seconds). */
export interface AssetAge {
  name: string;
  builtAt: number;
}

/** How long an old build's assets stay in later images. */
export const carryForSeconds = 7 * 24 * 60 * 60;

/** Parses the ages file: one `builtAt<TAB>name` line per asset. */
export function parseAssetAges(text: string): AssetAge[] {
  return text
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => {
      const [builtAt = "", name = ""] = line.split("\t");
      const seconds = Number(builtAt);
      if (name === "" || !Number.isInteger(seconds)) {
        throw new Error(`bad asset ages line: ${line}`);
      }
      return { name, builtAt: seconds };
    });
}

export function formatAssetAges(ages: readonly AssetAge[]): string {
  return ages.map((age) => `${String(age.builtAt)}\t${age.name}\n`).join("");
}

/**
 * The new image's ages: its own files, built now, then the previous
 * image's files it lacks, while they are under a week old. `previousAges`
 * is undefined for a previous image from before the ages file, whose files
 * all count as built now.
 */
export function carriedAssetAges(
  built: readonly string[],
  previousFiles: readonly string[],
  previousAges: readonly AssetAge[] | undefined,
  now: number,
): AssetAge[] {
  const own = new Set(built);
  const present = new Set(previousFiles);
  const previous =
    previousAges ?? previousFiles.map((name) => ({ name, builtAt: now }));
  return [
    ...built.map((name) => ({ name, builtAt: now })),
    ...previous.filter(
      (age) =>
        !own.has(age.name) &&
        present.has(age.name) &&
        now - age.builtAt < carryForSeconds,
    ),
  ];
}
