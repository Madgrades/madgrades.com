import { test } from "node:test";
import assert from "node:assert/strict";
import { choseClassic, newChoiceHref } from "./rolloutChoice.js";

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
