import {
  instructorNameOrder,
  type ListPage,
  type VisitorApi,
} from "../../api/server/madgrades-api.ts";
import type { Instructor } from "../../domain/course/course.ts";
import type { Letter } from "./letter-index.ts";

/**
 * A page of the instructors whose names start with `letter`, A to Z, with
 * how many there are. Names that start with no letter sort before A.
 */
export async function instructorsByLetter(
  api: Pick<VisitorApi, "instructorNameRange" | "listInstructors">,
  letter: Letter,
  page: number,
  pageSize: number,
): Promise<ListPage<Instructor>> {
  const next = String.fromCharCode(letter.charCodeAt(0) + 1);
  const { start, end } = await api.instructorNameRange(letter, next);
  const offset = start + (page - 1) * pageSize;
  if (offset >= end) {
    return { items: [], total: end - start };
  }
  const { items } = await api.listInstructors({
    filter: "",
    orderBy: instructorNameOrder,
    offset,
    pageSize: Math.min(pageSize, end - offset),
  });
  return { items, total: end - start };
}
