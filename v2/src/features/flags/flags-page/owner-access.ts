import { verifyAccessToken } from "../../../site/flags/flag-signing.ts";

/**
 * Tokens already used, by expiry, so each /flags link works once per server.
 * A token dies within `tokenSeconds` anyway; this stops the same link, seen
 * in a history or a log, from working twice meanwhile.
 */
export class UsedTokens {
  readonly #used = new Map<string, number>();

  /** True the first time a genuine, unexpired token is redeemed. */
  redeem(key: string, token: string, nowSeconds: number): boolean {
    for (const [used, expires] of this.#used) {
      if (expires <= nowSeconds) {
        this.#used.delete(used);
      }
    }
    if (this.#used.has(token) || !verifyAccessToken(key, token, nowSeconds)) {
      return false;
    }
    this.#used.set(token, Number(token.slice(0, token.indexOf("."))));
    return true;
  }
}

/** This server's used tokens. */
export const usedTokens = new UsedTokens();
