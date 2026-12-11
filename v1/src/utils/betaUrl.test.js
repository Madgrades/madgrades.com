import { test } from "node:test";
import assert from "node:assert/strict";
import { buildBetaUrl } from "./betaUrl.js";

test("links to the same page on the beta, tagged as the invite", () => {
  assert.equal(
    buildBetaUrl("/courses/abc", "", ""),
    "https://beta.madgrades.com/courses/abc?utm_source=madgrades.com&utm_medium=beta_invite",
  );
});

test("keeps the page's own query and hash after the invite tag", () => {
  assert.equal(
    buildBetaUrl("/search", "?query=calc&page=2", "#results"),
    "https://beta.madgrades.com/search?query=calc&page=2&utm_source=madgrades.com&utm_medium=beta_invite#results",
  );
});

test("sends the dev toggle page to the beta home", () => {
  assert.equal(
    buildBetaUrl("/toggle_dev", "?x=1", ""),
    "https://beta.madgrades.com/?utm_source=madgrades.com&utm_medium=beta_invite",
  );
});

test("leaves the page's query encoding as it was", () => {
  assert.equal(
    buildBetaUrl("/search", "?query=comp%20sci", ""),
    "https://beta.madgrades.com/search?query=comp%20sci&utm_source=madgrades.com&utm_medium=beta_invite",
  );
});
