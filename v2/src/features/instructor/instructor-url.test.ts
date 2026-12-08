import { describe, expect, it } from "vitest";
import { instructorKey, movedInstructorUrl } from "./instructor-url.ts";

describe("instructorKey", () => {
  it("reads a code, or an employee ID padded as the API names it", () => {
    expect(instructorKey("vzghw")).toBe("vzghw");
    expect(instructorKey("VZGHW")).toBe("vzghw");
    expect(instructorKey("0006043085")).toBe("0006043085");
    expect(instructorKey("6043085")).toBe("0006043085");
  });

  it("finds nothing in anything else", () => {
    for (const segment of ["", "0", "abc-1", "12345678901"]) {
      expect(instructorKey(segment)).toBeUndefined();
    }
  });
});

describe("movedInstructorUrl", () => {
  const renault = { code: "vzghw", name: "MARC RENAULT" };
  const url = (segment: string, label = "", search = "") => ({
    segment,
    label,
    search,
  });

  it("stays at the code alone or with the current label", () => {
    expect(movedInstructorUrl(url("vzghw"), renault)).toBeUndefined();
    expect(
      movedInstructorUrl(url("vzghw", "marc-renault"), renault),
    ).toBeUndefined();
  });

  it("moves an employee ID, another label or capitals to the current URL", () => {
    expect(movedInstructorUrl(url("0006043085", "", "?x=1"), renault)).toBe(
      "/instructors/vzghw/marc-renault?x=1",
    );
    expect(movedInstructorUrl(url("vzghw", "renault"), renault)).toBe(
      "/instructors/vzghw/marc-renault",
    );
    expect(movedInstructorUrl(url("VZGHW"), renault)).toBe(
      "/instructors/vzghw/marc-renault",
    );
  });
});
