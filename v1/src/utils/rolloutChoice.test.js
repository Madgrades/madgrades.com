import { test } from "node:test";
import assert from "node:assert/strict";
import {
  choseClassic,
  choseNew,
  newChoiceHref,
  newInviteHref,
} from "./rolloutChoice.js";

test("reads the classic choice from the cookie string", () => {
  assert.equal(choseClassic("a=1; mg_variant=classic; b=2"), true);
  assert.equal(choseClassic("mg_variant=classic"), true);
});

test("ignores other choices and look-alike cookies", () => {
  assert.equal(choseClassic(""), false);
  assert.equal(choseClassic("mg_variant=new"), false);
  assert.equal(choseClassic("xmg_variant=classic"), false);
  assert.equal(choseClassic("mg_variant=classicx"), false);
});

test("reads the new choice from the cookie string", () => {
  assert.equal(choseNew("a=1; mg_variant=new; b=2"), true);
  assert.equal(choseNew("mg_variant=new"), true);
  assert.equal(choseNew(""), false);
  assert.equal(choseNew("mg_variant=classic"), false);
  assert.equal(choseNew("mg_variant=newer"), false);
});

test("links to the same page with variant=new", () => {
  assert.equal(newChoiceHref("/", ""), "/?variant=new");
  assert.equal(
    newChoiceHref("/search", "?query=calc&page=2"),
    "/search?query=calc&page=2&variant=new",
  );
  assert.equal(
    newChoiceHref("/courses/abc", "?variant=classic"),
    "/courses/abc?variant=new",
  );
});

test("the invite opts in on the same page, tagged as the invite", () => {
  assert.equal(
    newInviteHref("/courses/abc", "", ""),
    "/courses/abc?utm_source=madgrades.com&utm_medium=beta_invite&variant=new",
  );
  assert.equal(
    newInviteHref("/search", "?query=calc&page=2", "#results"),
    "/search?query=calc&page=2&utm_source=madgrades.com&utm_medium=beta_invite&variant=new#results",
  );
});

test("the invite never links off madgrades.com", () => {
  for (const href of [
    newInviteHref("/", "", ""),
    newInviteHref("//evil.example/x", "", ""),
    newInviteHref("/search", "?query=comp%20sci", ""),
  ]) {
    assert.ok(href.startsWith("/") && !href.startsWith("//"), href);
    assert.ok(!href.includes("beta.madgrades.com"), href);
  }
});

test("sends the dev toggle page to the home page", () => {
  assert.equal(
    newInviteHref("/toggle_dev", "?x=1", ""),
    "/?utm_source=madgrades.com&utm_medium=beta_invite&variant=new",
  );
});
