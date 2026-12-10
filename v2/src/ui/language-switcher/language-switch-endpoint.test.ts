import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import * as endpoint from "./language-switch-endpoint.ts";

async function switchTo(query: string): Promise<Response> {
  const container = await AstroContainer.create();
  return container.renderToResponse(endpoint as never, {
    routeType: "endpoint",
    request: new Request(`http://localhost:4321/lang?${query}`),
  });
}

describe("GET /lang", () => {
  it("saves the choice for a year and goes back to the page", async () => {
    const response = await switchTo(
      "to=zh-CN&back=%2Fcourses%2Fabc%3FtermCode%3D1252",
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/courses/abc?termCode=1252");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^lang=zh-CN;/);
    expect(cookie).toContain("Max-Age=31536000");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("HttpOnly");
  });

  it("sets nothing for a language it doesn't have, and stays on the site", async () => {
    const response = await switchTo("to=fr&back=https%3A%2F%2Fevil.example");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/");
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
