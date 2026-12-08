import { createRouterTransport } from "@connectrpc/connect";
import { describe, expect, it } from "vitest";
import { SubjectService } from "../../gen/madgrades/v2/subject_pb.ts";
import { VersionService } from "../../gen/madgrades/v2/version_pb.ts";
import { MadgradesApi } from "./madgrades-api.ts";
import { siteHeaders } from "./transport.ts";

/** An API whose SearchSubjects records the headers of each call. */
function recordingApi() {
  const calls: Headers[] = [];
  const transport = createRouterTransport(
    ({ service }) => {
      service(VersionService, {
        getVersion: () => ({ dataVersion: "v1" }),
      });
      service(SubjectService, {
        searchSubjects(_, context) {
          calls.push(context.requestHeader);
          return { subjects: [] };
        },
      });
    },
    {
      transport: {
        interceptors: [
          siteHeaders({
            apiUrl: "http://api-v2:8080",
            siteKey: "mg_site",
            siteOrigin: "https://madgrades.com",
          }),
        ],
      },
    },
  );
  return { api: new MadgradesApi(transport), calls };
}

describe("siteHeaders", () => {
  it("sends the site key, origin, visitor and one page ID per render", async () => {
    const { api, calls } = recordingApi();
    const first = api.forVisitor("203.0.113.9");
    const second = api.forVisitor(undefined);
    await first.searchSubjects("comp", 8);
    await first.searchSubjects("math", 8);
    await second.searchSubjects("chem", 8);
    const [a, b, c] = calls;
    expect(a?.get("authorization")).toBe("Bearer mg_site");
    expect(a?.get("origin")).toBe("https://madgrades.com");
    expect(a?.get("x-forwarded-for")).toBe("203.0.113.9");
    expect(c?.get("x-forwarded-for")).toBeNull();
    const page = a?.get("madgrades-page");
    expect(page).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-/);
    expect(b?.get("madgrades-page")).toBe(page);
    expect(c?.get("madgrades-page")).toMatch(/^[0-9a-f-]{36}$/);
    expect(c?.get("madgrades-page")).not.toBe(page);
  });
});
