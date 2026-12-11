import { test } from "node:test";
import assert from "node:assert/strict";
import { betaInviteTracker } from "./betaInviteEvents.js";

function recordingGtag() {
  const calls = [];
  return { getGtag: () => (...args) => calls.push(args), calls };
}

test("a view sends beta_invite_view with the page path", () => {
  const { getGtag, calls } = recordingGtag();
  betaInviteTracker(getGtag).view("/courses/abc?x=1");
  assert.deepEqual(calls, [
    ["event", "beta_invite_view", { page_path: "/courses/abc?x=1" }],
  ]);
});

test("counts one view per page load, however often the seam renders", () => {
  const { getGtag, calls } = recordingGtag();
  const tracker = betaInviteTracker(getGtag);
  tracker.view("/");
  tracker.view("/courses/abc");
  assert.deepEqual(calls, [["event", "beta_invite_view", { page_path: "/" }]]);
});

test("a click goes by beacon so leaving for the beta does not drop it", () => {
  const { getGtag, calls } = recordingGtag();
  betaInviteTracker(getGtag).click("/search?query=calc");
  assert.deepEqual(calls, [
    [
      "event",
      "beta_invite_click",
      { page_path: "/search?query=calc", transport_type: "beacon" },
    ],
  ]);
});

test("a dismissal sends beta_invite_dismiss with the page path", () => {
  const { getGtag, calls } = recordingGtag();
  betaInviteTracker(getGtag).dismiss("/");
  assert.deepEqual(calls, [["event", "beta_invite_dismiss", { page_path: "/" }]]);
});

test("sends nothing when GA is not on the page", () => {
  const tracker = betaInviteTracker(() => undefined);
  assert.doesNotThrow(() => {
    tracker.view("/");
    tracker.click("/");
    tracker.dismiss("/");
  });
});
