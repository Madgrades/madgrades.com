/** A page of names in the API's order, with how many there are in all. */
export interface NamePage {
  readonly names: readonly string[];
  readonly total: number;
}

/** Where a run of names starts in a list, and where the next one does. */
export interface NameRange {
  readonly start: number;
  readonly end: number;
}

/** How many names each call reads. */
const pageSize = 100;

/**
 * How many pages each round reads at once. Each round cuts what is left to
 * an eighth, so 32,000 names take 3 rounds after the first page.
 */
const probesPerRound = 7;

/**
 * Finds the names from `from` up to but not including `to` in a list sorted
 * by plain character order, for an API that can't filter by first letter.
 */
export async function findNameRange(
  read: (skip: number, pageSize: number) => Promise<NamePage>,
  from: string,
  to: string,
): Promise<NameRange> {
  const pages = new Map<number, Promise<NamePage>>();
  // Both ends start from the same pages, so each is read once.
  const page = (index: number) => {
    const reading = pages.get(index) ?? read(index * pageSize, pageSize);
    pages.set(index, reading);
    return reading;
  };
  const { total } = await page(0);

  async function countBefore(boundary: string): Promise<number> {
    let low = 0;
    let high = Math.ceil(total / pageSize);
    while (low < high) {
      const step = (high - low) / (probesPerRound + 1);
      const probes = [
        ...new Set(
          Array.from(
            { length: probesPerRound },
            (_, n) => low + Math.floor(step * (n + 1)),
          ),
        ),
      ];
      const firsts = await Promise.all(
        probes.map(async (index) => ({
          index,
          first: (await page(index)).names.findIndex(
            (name) => name >= boundary,
          ),
        })),
      );
      for (const { index, first } of firsts) {
        if (first > 0) {
          return index * pageSize + first;
        }
        if (first === 0) {
          high = index;
          break;
        }
        low = index + 1;
      }
    }
    return Math.min(low * pageSize, total);
  }

  const [start, end] = await Promise.all([countBefore(from), countBefore(to)]);
  return { start, end };
}
