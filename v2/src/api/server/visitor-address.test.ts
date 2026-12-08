import { describe, expect, it } from "vitest";
import { visitorAddress } from "./visitor-address.ts";

describe("visitorAddress", () => {
  it("takes the proxy's last entry behind a trusted proxy", () => {
    expect(
      visitorAddress({
        forwardedFor: "1.1.1.1, 203.0.113.9",
        connectionAddress: "10.0.0.2",
        trustedProxy: true,
      }),
    ).toBe("203.0.113.9");
  });

  it("ignores the header when the proxy isn't trusted", () => {
    expect(
      visitorAddress({
        forwardedFor: "1.1.1.1",
        connectionAddress: "10.0.0.2",
        trustedProxy: false,
      }),
    ).toBe("10.0.0.2");
  });

  it("falls back to the connection without a header", () => {
    expect(
      visitorAddress({
        forwardedFor: null,
        connectionAddress: "::1",
        trustedProxy: true,
      }),
    ).toBe("::1");
  });
});
