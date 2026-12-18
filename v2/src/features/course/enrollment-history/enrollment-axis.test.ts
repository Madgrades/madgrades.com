import {
  countAxis,
  labelledIndexes,
  zoomedCountAxis,
} from "./enrollment-axis.ts";

describe("countAxis", () => {
  it("fits the largest count with round steps", () => {
    expect(countAxis(1234)).toEqual({ max: 1500, ticks: [0, 500, 1000, 1500] });
    expect(countAxis(240)).toEqual({ max: 300, ticks: [0, 100, 200, 300] });
    expect(countAxis(70)).toEqual({ max: 75, ticks: [0, 25, 50, 75] });
  });

  it("never steps by a fraction of a student", () => {
    expect(countAxis(2)).toEqual({ max: 2, ticks: [0, 1, 2] });
  });

  it("has a scale with nobody enrolled", () => {
    expect(countAxis(0)).toEqual({ max: 1, ticks: [0, 1] });
  });
});

describe("zoomedCountAxis", () => {
  it("zooms to the counts on round steps", () => {
    expect(zoomedCountAxis([1180, 1234, undefined, 1302])).toEqual({
      min: 1000,
      max: 1400,
      ticks: [1000, 1200, 1400],
    });
  });

  it("spans at least a quarter of the bars' axis", () => {
    // Bars run to 150, so a few students' wobble keeps 40 of room.
    expect(zoomedCountAxis([100, 105, 110])).toEqual({
      min: 100,
      max: 140,
      ticks: [100, 120, 140],
    });
    expect(zoomedCountAxis([5])).toEqual({ min: 5, max: 7, ticks: [5, 6, 7] });
  });

  it("reaches 0 when the counts do", () => {
    expect(zoomedCountAxis([20, 300])).toEqual({
      min: 0,
      ...countAxis(300),
    });
  });

  it("falls back to the bars' axis without counts", () => {
    expect(zoomedCountAxis([undefined])).toEqual({
      min: 0,
      max: 1,
      ticks: [0, 1],
    });
    expect(zoomedCountAxis([0, 0])).toEqual({ min: 0, max: 1, ticks: [0, 1] });
  });
});

describe("labelledIndexes", () => {
  it("labels every term when few", () => {
    expect([...labelledIndexes(3, 5)]).toEqual([0, 1, 2]);
  });

  it("labels the ends and evenly between", () => {
    expect([...labelledIndexes(40, 5)]).toEqual([0, 10, 20, 29, 39]);
  });

  it("leaves out a label a single term from the next on a short range", () => {
    // Evenly, 4 terms with 3 labels would be 0, 2 and 3.
    expect([...labelledIndexes(4, 3)]).toEqual([0, 3]);
    expect([...labelledIndexes(4, 2)]).toEqual([0, 3]);
    expect([...labelledIndexes(6, 4)]).toEqual([0, 2, 5]);
    expect([...labelledIndexes(5, 3)]).toEqual([0, 2, 4]);
  });
});
