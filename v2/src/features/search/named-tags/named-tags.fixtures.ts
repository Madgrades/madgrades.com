import type { DesignationList } from "../../../domain/course/course-tags.ts";

const tag = (slug: string, category: string, value: string) =>
  ({ slug, category, value, courseCount: 10 }) satisfies DesignationList;

/** Some of the 2026-27 catalog's tags, with the API's slugs. */
export const catalogTags: readonly DesignationList[] = [
  tag("core-gened/humanities-and-arts", "Core GenEd", "Humanities & Arts"),
  tag(
    "core-gened/civics-and-perspectives",
    "Core GenEd",
    "Civics & Perspectives",
  ),
  tag("breadth/humanities", "Breadth", "Humanities"),
  tag("breadth/literature", "Breadth", "Literature"),
  tag("comm-qr/communication-a", "Comm QR", "Communication A"),
  tag("comm-qr/communication-b", "Comm QR", "Communication B"),
  tag(
    "comm-qr/quantitative-reasoning-a",
    "Comm QR",
    "Quantitative Reasoning A",
  ),
  tag(
    "comm-qr/quantitative-reasoning-b",
    "Comm QR",
    "Quantitative Reasoning B",
  ),
  tag("ethnic-st/ethnic-studies", "Ethnic St", "Ethnic Studies"),
  tag("level/elementary", "Level", "Elementary"),
];
