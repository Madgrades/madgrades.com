import { test } from "node:test";
import assert from "node:assert/strict";
import { watchAdSlotView } from "./adSlotView.js";

function fakeObserver() {
  const made = [];
  class Observer {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.disconnected = false;
      made.push(this);
    }
    observe(element) {
      this.element = element;
    }
    disconnect() {
      this.disconnected = true;
    }
  }
  return { Observer, made };
}

test("sends ad_slot_view once, when half the slot is on screen", () => {
  const { Observer, made } = fakeObserver();
  const sent = [];
  const gtag = (...args) => sent.push(args);
  const slot = {};
  watchAdSlotView(slot, "sidebar", () => gtag, Observer);
  const [watcher] = made;
  assert.equal(watcher.element, slot);
  assert.deepEqual(watcher.options, { threshold: 0.5 });

  watcher.callback([{ isIntersecting: false }]);
  assert.deepEqual(sent, []);
  watcher.callback([{ isIntersecting: true }]);
  assert.deepEqual(sent, [
    ["event", "ad_slot_view", { ad_placement: "sidebar" }],
  ]);
  assert.equal(watcher.disconnected, true);
});

test("does nothing without an element or IntersectionObserver", () => {
  assert.doesNotThrow(() =>
    watchAdSlotView(null, "sidebar", () => undefined, undefined)(),
  );
});
