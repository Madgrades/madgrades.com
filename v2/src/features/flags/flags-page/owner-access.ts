import { verifyAccessToken } from "../../../site/flags/flag-signing.ts";
import { claimOnce } from "../../../site/worker-claims.ts";

/** Claims `id` until `expires`; true the first time. */
export type Claim = (id: string, expires: number) => Promise<boolean>;

/**
 * Tokens already used, by expiry, so each /flags link works once per server,
 * in whichever of its workers (src/site/worker-claims.ts). A token dies
 * within `tokenSeconds` anyway; this stops the same link, seen in a history
 * or a log, from working twice meanwhile.
 */
export class UsedTokens {
  readonly #claim: Claim;

  constructor(claim: Claim) {
    this.#claim = claim;
  }

  /** True the first time a genuine, unexpired token is redeemed. */
  async redeem(
    key: string,
    token: string,
    nowSeconds: number,
  ): Promise<boolean> {
    if (!verifyAccessToken(key, token, nowSeconds)) {
      return false;
    }
    return this.#claim(token, Number(token.slice(0, token.indexOf("."))));
  }
}

/** This server's used tokens. */
export const usedTokens = new UsedTokens(claimOnce);
