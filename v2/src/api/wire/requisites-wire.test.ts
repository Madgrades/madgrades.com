import { create } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";
import {
  CourseRequisitesSchema,
  CourseRequisites_ParseCoverage as Coverage,
} from "../../gen/madgrades/v2/requisites_pb.ts";
import { guideRequisitesFromWire } from "./requisites-wire.ts";

const from = (parseCoverage: Coverage, text = "") =>
  guideRequisitesFromWire(
    create(CourseRequisitesSchema, { parseCoverage, text }),
  );

describe("guideRequisitesFromWire", () => {
  it("keeps the Guide's words however much of them was read", () => {
    for (const coverage of [
      Coverage.FULL,
      Coverage.PARTIAL,
      Coverage.UNPARSED,
    ]) {
      expect(from(coverage, "First Year Student")).toMatchObject({
        kind: "stated",
        text: "First Year Student",
      });
    }
  });
  it("reads only a bare None as none", () => {
    expect(from(Coverage.NONE, "None")?.kind).toBe("none");
    for (const text of [
      "None. Not open to students with credit for ITALIAN 102",
      "Not open to students with credit for ACCT I S 300",
    ]) {
      expect(from(Coverage.NONE, text)).toMatchObject({ kind: "stated", text });
    }
  });
  it("never reads missing data as none", () => {
    expect(from(Coverage.NOT_IN_CATALOG)?.kind).toBe("not-in-guide");
    expect(from(Coverage.NONE)).toBeUndefined();
    expect(from(Coverage.UNSPECIFIED)).toBeUndefined();
    expect(guideRequisitesFromWire(undefined)).toBeUndefined();
  });
});
