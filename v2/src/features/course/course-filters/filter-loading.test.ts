// @vitest-environment jsdom
import {
  changedCourseFilters,
  changeOutcome,
  watchFilterForms,
} from "./filter-loading.ts";

const offlineText = "You're offline. Couldn't load that selection.";

function setOnline(online: boolean) {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    get: () => online,
  });
}

/** The course page as rendered for Spring 2022, with its chart. */
function renderPage() {
  document.body.innerHTML = `
    <form data-auto-submit>
      <select name="termCode">
        <option value="">All semesters</option>
        <option value="1224" selected>Spring 2022</option>
      </select>
      <p role="status" data-offline-message="${offlineText}"></p>
    </form>
    <div data-filter-results></div>`;
  const form = document.querySelector("form");
  const select = document.querySelector("select");
  const status = document.querySelector("[role=status]");
  const chart = document.querySelector("[data-filter-results]");
  if (form === null || select === null || status === null || chart === null) {
    throw new Error("the page didn't render");
  }
  const submit = vi.spyOn(form, "submit").mockImplementation(() => undefined);
  return { form, select, status, chart, submit };
}

function choose(select: HTMLSelectElement, value: string) {
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

describe("changeOutcome", () => {
  it("loads only when the browser is online", () => {
    expect(changeOutcome(true)).toEqual({ kind: "load" });
    expect(changeOutcome(false)).toEqual({ kind: "offline" });
  });
});

describe("watchFilterForms", () => {
  afterEach(() => {
    setOnline(true);
    vi.restoreAllMocks();
  });

  it("marks the chart busy and loads the new choice", () => {
    setOnline(true);
    const { select, chart, status, submit } = renderPage();
    watchFilterForms();
    choose(select, "");
    expect(chart).toHaveAttribute("aria-busy", "true");
    expect(submit).toHaveBeenCalledOnce();
    // "All" stays out of the URL.
    expect(select.disabled).toBe(true);
    expect(status).toHaveTextContent("");
  });

  it("offline, puts the rendered choice back and says why", () => {
    setOnline(false);
    const { select, chart, status, submit } = renderPage();
    watchFilterForms();
    choose(select, "");
    expect(submit).not.toHaveBeenCalled();
    expect(select.value).toBe("1224");
    expect(chart).not.toHaveAttribute("aria-busy");
    expect(status).toHaveTextContent(offlineText);
  });

  it("offline, stops a picker's submit", () => {
    setOnline(false);
    const { form, status } = renderPage();
    watchFilterForms();
    const event = new SubmitEvent("submit", { cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(status).toHaveTextContent(offlineText);
  });

  it("going offline mid-load stops it and puts the choice back", () => {
    setOnline(true);
    const { select, chart, status } = renderPage();
    const stop = vi.spyOn(window, "stop").mockImplementation(() => undefined);
    watchFilterForms();
    choose(select, "");
    setOnline(false);
    dispatchEvent(new Event("offline"));
    expect(stop).toHaveBeenCalledOnce();
    expect(select.disabled).toBe(false);
    expect(select.value).toBe("1224");
    expect(chart).not.toHaveAttribute("aria-busy");
    expect(status).toHaveTextContent(offlineText);
  });

  it("shown again from the back-forward cache, matches the page", () => {
    setOnline(true);
    const { select, chart, status } = renderPage();
    watchFilterForms();
    choose(select, "");
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    expect(select.disabled).toBe(false);
    expect(select.value).toBe("1224");
    expect(chart).not.toHaveAttribute("aria-busy");
    expect(status).toHaveTextContent("");
  });
});

describe("changedCourseFilters", () => {
  it("names the instructor and term pickers that differ from the URL", () => {
    const current = new URLSearchParams("instructorId=7&termCode=1224");
    expect(
      changedCourseFilters(current, [
        ["instructorId", "7"],
        ["termCode", ""],
      ]),
    ).toEqual(["term"]);
    expect(
      changedCourseFilters(new URLSearchParams(), [
        ["firstInstructorId", "9"],
        ["firstTermCode", ""],
        ["compareWith", "gmup"],
      ]),
    ).toEqual(["instructor"]);
  });
});

describe("course_filter_change", () => {
  afterEach(() => {
    delete window.analyticsEvent;
    window.history.replaceState(null, "", "/");
    vi.restoreAllMocks();
  });

  it("is sent once with the picker that changed", () => {
    setOnline(true);
    window.history.replaceState(null, "", "/?termCode=1224");
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    const { select } = renderPage();
    watchFilterForms();
    choose(select, "");
    expect(analyticsEvent).toHaveBeenCalledOnce();
    expect(analyticsEvent).toHaveBeenCalledWith("course_filter_change", {
      filter_name: "term",
    });
  });
});
