import { describe, expect, it } from "vitest";
import { GET } from "./timeframe-switch-endpoint.ts";

function call(query: string): Response {
  const url = new URL(`https://madgrades.com/timeframe?${query}`);
  return GET({ url } as Parameters<typeof GET>[0]) as Response;
}

describe("/timeframe endpoint", () => {
  it("sets the mg_range cookie and redirects back cleanly without URL overrides", () => {
    const res = call(
      "to=5y&back=%2Fcourses%2Fgxsj%3FinstructorId%3D001%26termCode%3D1222%26range%3D10y",
    );
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/courses/gxsj?instructorId=001");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("set-cookie")).toContain("mg_range=5y;");
    expect(res.headers.get("set-cookie")).toContain("Path=/");
    expect(res.headers.get("set-cookie")).toContain("SameSite=Lax");
  });

  it("ignores invalid presets and still redirects safely", () => {
    const res = call("to=bogus&back=https%3A%2F%2Fevil.example%2F");
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/");
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});
