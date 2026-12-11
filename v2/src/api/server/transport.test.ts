import {
  Code,
  ConnectError,
  createRouterTransport,
  createClient,
} from "@connectrpc/connect";
import { describe, expect, it } from "vitest";
import { SubjectService } from "../../gen/madgrades/v2/subject_pb.ts";
import { VersionService } from "../../gen/madgrades/v2/version_pb.ts";
import { ApiTiming } from "./api-timing.ts";
import { MadgradesApi } from "./madgrades-api.ts";
import {
  retryRateLimitedOnce,
  retryUnavailable,
  siteHeaders,
} from "./transport.ts";

/**
 * A client whose GetVersion fails with each of `failures`, then answers.
 * A failure is a code, or a code and the `retry-after` it sends.
 */
function versionClient(
  failures: readonly (Code | readonly [Code, string])[],
  interceptors = [retryUnavailable([1, 1, 1])],
) {
  let calls = 0;
  const transport = createRouterTransport(
    ({ service }) => {
      service(VersionService, {
        getVersion() {
          const failure = failures[calls++];
          if (failure !== undefined) {
            const [code, retryAfter] =
              typeof failure === "number" ? [failure, undefined] : failure;
            throw new ConnectError(
              "failed",
              code,
              retryAfter === undefined
                ? undefined
                : new Headers({ "retry-after": retryAfter }),
            );
          }
          return { dataVersion: "v1" };
        },
      });
    },
    { transport: { interceptors } },
  );
  return {
    client: createClient(VersionService, transport),
    calls: () => calls,
  };
}

describe("retryUnavailable", () => {
  it("tries again while the call is unavailable", async () => {
    const { client, calls } = versionClient([
      Code.Unavailable,
      Code.Unavailable,
    ]);
    const version = await client.getVersion({ name: "version" });
    expect(version.dataVersion).toBe("v1");
    expect(calls()).toBe(3);
  });

  it("gives up after its last delay", async () => {
    const { client, calls } = versionClient(
      Array<Code>(9).fill(Code.Unavailable),
    );
    await expect(client.getVersion({ name: "version" })).rejects.toMatchObject({
      code: Code.Unavailable,
    });
    expect(calls()).toBe(4);
  });

  it("does not retry other errors", async () => {
    const { client, calls } = versionClient([Code.ResourceExhausted]);
    await expect(client.getVersion({ name: "version" })).rejects.toMatchObject({
      code: Code.ResourceExhausted,
    });
    expect(calls()).toBe(1);
  });
});

describe("retryRateLimitedOnce", () => {
  const retryOnce = [retryRateLimitedOnce(1)];

  it("tries a call over the limit for a second once more", async () => {
    const { client, calls } = versionClient(
      [[Code.ResourceExhausted, "1"]],
      retryOnce,
    );
    const version = await client.getVersion({ name: "version" });
    expect(version.dataVersion).toBe("v1");
    expect(calls()).toBe(2);
  });

  it("gives up after the one retry", async () => {
    const { client, calls } = versionClient(
      [
        [Code.ResourceExhausted, "1"],
        [Code.ResourceExhausted, "1"],
      ],
      retryOnce,
    );
    await expect(client.getVersion({ name: "version" })).rejects.toMatchObject({
      code: Code.ResourceExhausted,
    });
    expect(calls()).toBe(2);
  });

  it("does not wait out a longer limit or retry other errors", async () => {
    for (const failure of [
      [Code.ResourceExhausted, "5"],
      Code.ResourceExhausted,
      Code.NotFound,
    ] as const) {
      const { client, calls } = versionClient([failure], retryOnce);
      await expect(client.getVersion({ name: "version" })).rejects.toThrow();
      expect(calls()).toBe(1);
    }
  });
});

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
    const first = api.forVisitor("203.0.113.9", new ApiTiming());
    const second = api.forVisitor(undefined, new ApiTiming());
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
    expect(a?.get("madgrades-check")).toBeNull();
  });

  it("forwards a check's key", async () => {
    const { api, calls } = recordingApi();
    await api
      .forVisitor("203.0.113.9", new ApiTiming(), "check-key")
      .searchSubjects("comp", 8);
    expect(calls[0]?.get("madgrades-check")).toBe("check-key");
  });
});
