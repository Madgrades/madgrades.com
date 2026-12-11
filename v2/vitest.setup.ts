import "@testing-library/jest-dom/vitest";
import { act, cleanup } from "@testing-library/preact/pure";
import { afterEach } from "vitest";

// Preact 11 runs effect cleanups of unmounted components on its after-paint
// timer. Testing Library's own cleanup unmounts outside act, so after the
// last test of a file that timer could fire once jsdom was torn down and
// throw "document is not defined". Unmounting inside act flushes them now.
afterEach(async () => {
  await act(() => {
    cleanup();
  });
});
