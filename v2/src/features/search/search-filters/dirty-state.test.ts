// @vitest-environment jsdom
import {
  initSearchFilterDirtyStates,
  wireSearchFilterDirtyState,
} from "./dirty-state.ts";

function buildForm(): HTMLFormElement {
  const form = document.createElement("form");
  form.className = "search-filters";
  form.innerHTML = `
    <input type="radio" name="sort" value="relevance" checked />
    <input type="radio" name="sort" value="grades" />
    <input type="checkbox" name="level" value="200" />
    <div class="chips"></div>
    <button type="submit">Apply filters</button>
  `;
  document.body.append(form);
  return form;
}

describe("wireSearchFilterDirtyState", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("starts clean and flips dirty when a filter changes, then clean again if reverted", () => {
    const form = buildForm();
    const cleanup = wireSearchFilterDirtyState(form);

    expect(form.dataset.dirty).toBe("false");

    const level = form.querySelector<HTMLInputElement>('input[name="level"]');
    if (level === null) {
      throw new Error("missing level input");
    }
    level.checked = true;
    level.dispatchEvent(new Event("change", { bubbles: true }));
    expect(form.dataset.dirty).toBe("true");

    level.checked = false;
    level.dispatchEvent(new Event("change", { bubbles: true }));
    expect(form.dataset.dirty).toBe("false");

    cleanup();
  });

  it("detects hidden inputs added or removed by EntitySelect islands", async () => {
    const form = buildForm();
    const cleanup = wireSearchFilterDirtyState(form);
    const chips = form.querySelector(".chips");
    if (chips === null) {
      throw new Error("missing chips container");
    }

    const hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.name = "subjects";
    hidden.value = "266";
    chips.append(hidden);

    await vi.waitFor(() => {
      expect(form.dataset.dirty).toBe("true");
    });

    hidden.remove();
    await vi.waitFor(() => {
      expect(form.dataset.dirty).toBe("false");
    });

    cleanup();
  });
});

describe("initSearchFilterDirtyStates", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("drops unapplied choices when Back restores the page from memory", async () => {
    const form = buildForm();
    initSearchFilterDirtyStates();
    const level = form.querySelector<HTMLInputElement>('input[name="level"]');
    level?.click();
    expect(form.dataset.dirty).toBe("true");

    const shown = (persisted: boolean) => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted }));
    };
    shown(false);
    expect(level?.checked).toBe(true);
    shown(true);
    expect(level?.checked).toBe(false);
    await vi.waitFor(() => {
      expect(form.dataset.dirty).toBe("false");
    });
  });
});
