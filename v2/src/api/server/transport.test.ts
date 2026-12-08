import {
  Code,
  ConnectError,
  createRouterTransport,
  createClient,
} from "@connectrpc/connect";
import { describe, expect, it } from "vitest";
import { VersionService } from "../../gen/madgrades/v2/version_pb.ts";
import { retryUnavailable } from "./transport.ts";

/** A client whose GetVersion fails with each of `failures`, then answers. */
function versionClient(failures: Code[]) {
  let calls = 0;
  const transport = createRouterTransport(
    ({ service }) => {
      service(VersionService, {
        getVersion() {
          const code = failures[calls++];
          if (code !== undefined) {
            throw new ConnectError("failed", code);
          }
          return { dataVersion: "v1" };
        },
      });
    },
    { transport: { interceptors: [retryUnavailable([1, 1, 1])] } },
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
