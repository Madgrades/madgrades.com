/**
 * Things that may happen once per server, however many workers serve it
 * (src/site/worker-pool.ts), such as redeeming a /flags link. With workers,
 * the primary holds the claims and each worker asks it over Node's IPC
 * channel; a single process holds its own.
 *
 * Plain Node with type stripping and no packages, as it runs in the image.
 */
import cluster, { type Worker } from "node:cluster";

/** Claimed ids, each kept until its expiry (Unix seconds). */
export class OnceClaims {
  readonly #claimed = new Map<string, number>();

  /** True the first time `id` is claimed before it expires. */
  claim(id: string, expires: number, nowSeconds: number): boolean {
    for (const [claimed, until] of this.#claimed) {
      if (until <= nowSeconds) {
        this.#claimed.delete(claimed);
      }
    }
    if (this.#claimed.has(id)) {
      return false;
    }
    this.#claimed.set(id, expires);
    return true;
  }
}

interface ClaimRequest {
  readonly kind: "madgrades-claim";
  readonly request: number;
  readonly id: string;
  readonly expires: number;
}

interface ClaimReply {
  readonly kind: "madgrades-claimed";
  readonly request: number;
  readonly first: boolean;
}

function isClaimRequest(message: unknown): message is ClaimRequest {
  return (
    typeof message === "object" &&
    message !== null &&
    (message as { kind?: unknown }).kind === "madgrades-claim"
  );
}

function isClaimReply(message: unknown): message is ClaimReply {
  return (
    typeof message === "object" &&
    message !== null &&
    (message as { kind?: unknown }).kind === "madgrades-claimed"
  );
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

/** In the primary: answers the workers' claims from one set. */
export function answerClaims(): void {
  const claims = new OnceClaims();
  cluster.on("message", (worker: Worker, message: unknown) => {
    if (isClaimRequest(message)) {
      const reply: ClaimReply = {
        kind: "madgrades-claimed",
        request: message.request,
        first: claims.claim(message.id, message.expires, nowSeconds()),
      };
      // A worker can die before its answer goes out; the send then fails
      // with an error that would otherwise stop the primary.
      if (worker.isConnected()) {
        worker.send(reply, (error: Error | null) => {
          if (error !== null) {
            console.error("A claim's answer was lost", error);
          }
        });
      }
    }
  });
}

const ownClaims = new OnceClaims();
const waiting = new Map<number, (first: boolean) => void>();
let nextRequest = 0;
let hearingReplies = false;
const claimTimeoutMs = 5_000;

/**
 * True the first time any process of this server claims `id` before
 * `expires` (Unix seconds).
 */
export function claimOnce(id: string, expires: number): Promise<boolean> {
  const send = process.send?.bind(process);
  if (!cluster.isWorker || send === undefined) {
    return Promise.resolve(ownClaims.claim(id, expires, nowSeconds()));
  }
  if (!hearingReplies) {
    hearingReplies = true;
    process.on("message", (message: unknown) => {
      if (isClaimReply(message)) {
        waiting.get(message.request)?.(message.first);
        waiting.delete(message.request);
      }
    });
  }
  nextRequest++;
  const request: ClaimRequest = {
    kind: "madgrades-claim",
    request: nextRequest,
    id,
    expires,
  };
  return new Promise((resolve) => {
    waiting.set(request.request, resolve);
    send(request);
    // An answer that never comes counts as already claimed, so a request
    // can't hang on it.
    setTimeout(() => {
      if (waiting.delete(request.request)) {
        resolve(false);
      }
    }, claimTimeoutMs).unref();
  });
}
