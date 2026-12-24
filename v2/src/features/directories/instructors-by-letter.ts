import type { ListPage, VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Instructor } from "../../domain/course/course.ts";
import { initialLetter, type Letter } from "./letter-index.ts";

type InstructorLister = Pick<VisitorApi, "listInstructors">;

/** How many names each step of the search for a letter reads at once. */
const probeSize = 100;

/** A page of every instructor in name order; the ID settles equal names. */
function byName(
  api: InstructorLister,
  offset: number,
  pageSize: number,
): Promise<ListPage<Instructor>> {
  return api.listInstructors({
    filter: "",
    orderBy: "display_name, name",
    offset,
    pageSize,
  });
}

/**
 * How many instructors come before the first one `isPast` holds for, found
 * by halving the list in name order: about 9 calls for 32,000 names, cached
 * per data version and mostly shared between letters.
 */
async function countBefore(
  api: InstructorLister,
  isPast: (initial: string) => boolean,
): Promise<number> {
  const { total } = await byName(api, 0, probeSize);
  let low = 0;
  let high = Math.ceil(total / probeSize);
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const { items } = await byName(api, middle * probeSize, probeSize);
    const first = items.findIndex(({ name }) => isPast(initialLetter(name)));
    if (first === -1) {
      low = middle + 1;
    } else if (first > 0) {
      return middle * probeSize + first;
    } else {
      high = middle;
    }
  }
  return Math.min(low * probeSize, total);
}

/**
 * A page of the instructors whose names start with `letter`, A to Z, with
 * how many there are. The API can't filter by first letter, so this finds
 * where the letter starts and ends in its list by name. Names that start
 * with no letter ("#") sort before A.
 */
export async function instructorsByLetter(
  api: InstructorLister,
  letter: Letter,
  page: number,
  pageSize: number,
): Promise<ListPage<Instructor>> {
  const [start, end] = await Promise.all([
    countBefore(api, (initial) => initial !== "#" && initial >= letter),
    countBefore(api, (initial) => initial !== "#" && initial > letter),
  ]);
  const offset = start + (page - 1) * pageSize;
  if (offset >= end) {
    return { items: [], total: end - start };
  }
  const { items } = await byName(api, offset, Math.min(pageSize, end - offset));
  return { items, total: end - start };
}
