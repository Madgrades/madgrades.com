import { lookFor } from "./look.ts";

describe("lookFor", () => {
  it("is parity unless clean is asked for", () => {
    expect(lookFor(null, undefined)).toBe("parity");
    expect(lookFor("other", undefined)).toBe("parity");
    expect(lookFor("clean", undefined)).toBe("clean");
  });

  it("lets the query override the remembered cookie", () => {
    expect(lookFor(null, "clean")).toBe("clean");
    expect(lookFor("parity", "clean")).toBe("parity");
  });
});
