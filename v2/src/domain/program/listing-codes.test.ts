import { describe, expect, it } from "vitest";
import { listingCodes } from "./listing-codes.ts";

describe("listingCodes", () => {
  it("splits a cross-listing into one code per subject", () => {
    expect(listingCodes("B M E/MED PHYS/PHMCOL-M/PHYSICS/RADIOL 619")).toEqual([
      "B M E 619",
      "MED PHYS 619",
      "PHMCOL-M 619",
      "PHYSICS 619",
      "RADIOL 619",
    ]);
  });

  it("keeps a single listing", () => {
    expect(listingCodes("COMP SCI 577")).toEqual(["COMP SCI 577"]);
  });

  it("keeps text with no number as it is", () => {
    expect(listingCodes("Capstone")).toEqual(["Capstone"]);
  });
});
