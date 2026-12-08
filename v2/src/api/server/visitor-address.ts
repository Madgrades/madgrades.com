/**
 * The visitor's address, which the site forwards to the API in
 * X-Forwarded-For so the API's per-address limits count each visitor rather
 * than the site. Behind a trusted proxy it is the last entry the proxy
 * appended; otherwise the connection's address.
 */
export function visitorAddress(input: {
  forwardedFor: string | null;
  connectionAddress: string | undefined;
  trustedProxy: boolean;
}): string | undefined {
  if (input.trustedProxy && input.forwardedFor !== null) {
    const last = input.forwardedFor.split(",").at(-1)?.trim();
    if (last !== undefined && last !== "") {
      return last;
    }
  }
  return input.connectionAddress;
}
