// @vitest-environment jsdom
import { hydrate } from "preact";
import { beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/preact";
import {
  algorithms,
  algorithmsWithGrades,
  compSciNames,
  fakeApi,
  noSubjectNames,
  searchBoxLabels,
} from "./search-box.fixtures.ts";
import { SearchBox } from "./search-box.tsx";
import { clearSuggestionCache } from "./suggestions.ts";

describe("SearchBox", () => {
  beforeEach(() => {
    clearSuggestionCache();
  });
  it("is a GET form to /search that works before it hydrates", () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([])}
      />,
    );
    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("action", "/search");
    expect(
      screen.getByRole("combobox", { name: "Search courses" }),
    ).toHaveAttribute("name", "query");
  });

  it("focuses on desktop load when asked without emitting SSR autofocus", () => {
    const { container } = render(
      <SearchBox
        variant="hero"
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([])}
      />,
    );
    const heroInput = screen.getByRole("combobox");
    expect(heroInput).not.toHaveAttribute("autofocus");
    expect(document.activeElement).toBe(heroInput);
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([])}
      />,
      { container: container.appendChild(document.createElement("div")) },
    );
    const headerInput = screen.getAllByRole("combobox")[1];
    expect(headerInput).not.toHaveAttribute("autofocus");
    expect(document.activeElement).toBe(heroInput);
  });

  it("does not autofocus on phones or coarse-pointer devices", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    try {
      render(
        <SearchBox
          variant="hero"
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          subjectNamesUrl={noSubjectNames}
          labels={searchBoxLabels}
          client={fakeApi([])}
        />,
      );
      const input = screen.getByRole("combobox");
      expect(input).not.toHaveAttribute("autofocus");
      expect(document.activeElement).not.toBe(input);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("suggests courses with their codes as you type", async () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={compSciNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithms])}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "algo" },
    });
    const option = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    await vi.waitFor(() => {
      expect(option).toHaveTextContent("COMP SCI 577");
    });
  });

  it("draws a grade sparkline on other matches and shows no GPA", async () => {
    const firstCourse = {
      ...algorithmsWithGrades,
      id: "math-340",
      code: "gmup",
      number: "340",
      codes: ["MATH 340"],
      title: "Elementary Matrix and Linear Algebra",
    };
    render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([firstCourse, algorithmsWithGrades])}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "alg" },
    });
    const option = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    expect(option).toHaveTextContent("COMP SCI 577");
    expect(option).toHaveTextContent("Fall 2025");
    expect(
      option.parentElement?.querySelectorAll(".grade-spark rect"),
    ).toHaveLength(7);
    expect(option.textContent).not.toMatch(/\d\.\d\d/);
  });

  it("renders a live grade chart without duplicating the top match or highlighting broad queries", async () => {
    const secondCourse = {
      ...algorithmsWithGrades,
      id: "math-340",
      code: "gmup",
      number: "340",
      codes: ["MATH 340"],
      title: "Elementary Matrix and Linear Algebra",
      offering: "every-term" as const,
      gradedPerYear: 1412,
    };
    const { container } = render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithmsWithGrades, secondCourse])}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "alg" },
    });
    const preview = await screen.findByRole("option", {
      name: /^COMP SCI 577 Introduction to Algorithms/,
    });
    expect(preview).toHaveAttribute(
      "href",
      "/courses/gxsj/introduction-to-algorithms",
    );
    expect(preview).not.toHaveClass("is-confident");
    expect(screen.queryByText("Full page")).toBeNull();
    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(preview).toHaveTextContent("COMP SCI 577");
    expect(preview).not.toHaveTextContent("500-level");
    expect(preview).toHaveTextContent("100 grades");
    expect(preview.textContent).not.toMatch(/\d\.\d\d/);
    expect(container.querySelectorAll(".search-box-live-bar")).toHaveLength(7);

    expect(container.querySelector(".search-box-preview-btn")).toBeNull();
    // A pointer-only shortcut, hidden from assistive technology.
    const sparkBtn = screen.getByLabelText(
      "Preview grade distribution: Elementary Matrix and Linear Algebra",
    );
    expect(sparkBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(sparkBtn);
    // The preview card, the first option, now shows the second course.
    await vi.waitFor(() => {
      expect(screen.getAllByRole("option")[0]).toHaveAccessibleName(
        /^MATH 340 Elementary Matrix and Linear Algebra/,
      );
    });
    expect(sparkBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(sparkBtn);
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toHaveTextContent("COMP SCI 577");
    expect(sparkBtn).toHaveAttribute("aria-pressed", "false");
  });

  it("highlights a high-confidence match and navigates on Enter", async () => {
    const secondCourse = {
      ...algorithmsWithGrades,
      id: "math-340",
      code: "gmup",
      number: "340",
      codes: ["MATH 340"],
      title: "Elementary Matrix and Linear Algebra",
    };
    const assign = vi.fn();
    vi.stubGlobal("location", { href: "http://localhost/", assign });
    try {
      render(
        <SearchBox
          variant="hero"
          subjectNamesUrl={noSubjectNames}
          labels={searchBoxLabels}
          client={fakeApi([algorithmsWithGrades, secondCourse])}
        />,
      );
      const input = screen.getByRole("combobox");
      fireEvent.input(input, { target: { value: "COMP SCI 577" } });
      const preview = await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      });
      expect(preview).toHaveClass("is-confident");
      fireEvent.keyDown(input, { key: "Enter" });
      expect(assign).toHaveBeenCalledWith(
        "/courses/gxsj/introduction-to-algorithms",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("auto-fills the box and shows live results when tapping a Try chip", async () => {
    render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithmsWithGrades])}
      />,
    );
    const chip = screen.getByRole("link", { name: "COMP SCI 300" });
    fireEvent.click(chip);
    expect(screen.getByRole("combobox")).toHaveValue("COMP SCI 300");
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();
  });

  it("renders server-selected Try chips including direct semester links", async () => {
    render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithmsWithGrades])}
        tryChips={[
          { kind: "query", label: "COMP SCI 300" },
          { kind: "query", label: "Mathematics" },
          { kind: "link", label: "Fall 2026", href: "/terms/fall-2026" },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Fall 2026" })).toHaveAttribute(
      "href",
      "/terms/fall-2026",
    );
    fireEvent.click(screen.getByRole("link", { name: "Mathematics" }));
    expect(screen.getByRole("combobox")).toHaveValue("Mathematics");
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();
  });

  it("does not open an empty dropdown on hero focus and closes focus mode on Back", () => {
    const { container } = render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithmsWithGrades])}
      />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.click(input);
    fireEvent.focus(input);
    expect(container.querySelector(".search-box")).toHaveClass("is-focused");
    expect(container.querySelector(".search-box-results")).not.toBeVisible();
    expect(screen.getByText("COMP SCI 300")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(container.querySelector(".search-box")).not.toHaveClass(
      "is-focused",
    );
  });

  it("keeps the dropdown open with skeleton blocks while changing queries", async () => {
    let resolveSecond:
      | ((result: {
          readonly courses: readonly (typeof algorithmsWithGrades)[];
          readonly subjects: readonly [];
          readonly instructors: readonly [];
          readonly designations: readonly [];
        }) => void)
      | undefined;
    let calls = 0;
    const api = fakeApi([algorithmsWithGrades]);
    const controlledApi = {
      ...api,
      suggest: (q: string, signal: AbortSignal) => {
        calls += 1;
        if (calls === 1) {
          return api.suggest(q, signal);
        }
        return new Promise<{
          readonly courses: readonly (typeof algorithmsWithGrades)[];
          readonly subjects: readonly [];
          readonly instructors: readonly [];
          readonly designations: readonly [];
        }>((resolve) => {
          resolveSecond = resolve;
        });
      },
    };
    const { container } = render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={controlledApi}
      />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.input(input, { target: { value: "alg" } });
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();

    fireEvent.input(input, { target: { value: "algo" } });
    expect(input).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(listbox).toBeVisible();
    expect(listbox).toHaveClass("is-loading");
    expect(container.querySelector(".search-box-skel-live")).not.toBeNull();
    expect(container.querySelectorAll(".search-box-skel-row")).toHaveLength(3);
    expect(screen.queryAllByRole("option")).toHaveLength(0);

    await vi.waitFor(() => {
      expect(resolveSecond).toBeDefined();
    });
    resolveSecond?.({
      courses: [algorithmsWithGrades],
      subjects: [],
      instructors: [],
      designations: [],
    });
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();
  });

  it("never swaps preview on link hover or focus, only via sparkline hover/tap or arrow keys", async () => {
    const secondCourse = {
      ...algorithmsWithGrades,
      id: "math-340",
      code: "gmup",
      number: "340",
      codes: ["MATH 340"],
      title: "Elementary Matrix and Linear Algebra",
    };
    render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithmsWithGrades, secondCourse])}
      />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.input(input, { target: { value: "alg" } });
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toHaveTextContent("COMP SCI 577");

    const secondary = screen.getByRole("option", {
      name: /Elementary Matrix and Linear Algebra/,
    });
    fireEvent.pointerEnter(secondary, { pointerType: "mouse" });
    fireEvent.focus(secondary);
    expect(
      screen.getByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();

    // A pointer-only shortcut, hidden from assistive technology.
    const sparkBtn = screen.getByLabelText(
      "Preview grade distribution: Elementary Matrix and Linear Algebra",
    );
    fireEvent.pointerEnter(sparkBtn, { pointerType: "mouse" });
    await vi.waitFor(() => {
      expect(screen.getAllByRole("option")[0]).toHaveAccessibleName(
        /^MATH 340 Elementary Matrix and Linear Algebra/,
      );
    });

    fireEvent.pointerLeave(sparkBtn, { pointerType: "mouse" });
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    await vi.waitFor(() => {
      expect(screen.getAllByRole("option")[0]).toHaveAccessibleName(
        /^MATH 340 Elementary Matrix and Linear Algebra/,
      );
    });

    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(
      await screen.findByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();
  });

  it("keeps open header dialog suggestions intact when blur has no relatedTarget", async () => {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("open", "");
    document.body.appendChild(dialog);
    try {
      render(
        <SearchBox
          variant="header"
          subjectNamesUrl={noSubjectNames}
          labels={searchBoxLabels}
          client={fakeApi([algorithmsWithGrades])}
        />,
        { container: dialog },
      );
      const input = screen.getByRole("combobox");
      fireEvent.focus(input);
      fireEvent.input(input, { target: { value: "alg" } });
      expect(
        await screen.findByRole("option", {
          name: /^COMP SCI 577 Introduction to Algorithms/,
        }),
      ).toBeInTheDocument();

      fireEvent.blur(input, { relatedTarget: null });
      expect(
        screen.getByRole("option", {
          name: /^COMP SCI 577 Introduction to Algorithms/,
        }),
      ).toBeVisible();
    } finally {
      dialog.remove();
    }
  });

  it("shows subject codes when the abbreviations don't load", async () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl="data:application/json,broken"
        labels={searchBoxLabels}
        client={fakeApi([algorithms])}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "algo" },
    });
    const option = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    expect(option).toHaveTextContent("266 577");
  });

  it("says when search is unavailable", async () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([], true)}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "algo" },
    });
    expect(
      await screen.findByText("Search is unavailable right now."),
    ).toBeInTheDocument();
  });

  it("shows a spinner in place of the search icon while searching", async () => {
    const { container } = render(
      <SearchBox
        variant="header"
        subjectNamesUrl={compSciNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithms])}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "algo" },
    });
    expect(container.querySelector(".spinner")).not.toBeNull();
    expect(screen.getByRole("search")).toHaveAttribute("aria-busy", "true");
    await screen.findByRole("option", { name: /Introduction to Algorithms/ });
    expect(container.querySelector(".spinner")).toBeNull();
  });

  it("types the loaded examples into the placeholder", async () => {
    // Reduced motion shows the first example still, so the test needn't wait.
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([])}
        examplesUrl={`data:application/json,${encodeURIComponent('["Chem 103"]')}`}
      />,
    );
    expect(screen.getByRole("combobox")).toHaveAttribute(
      "placeholder",
      "Search...",
    );
    await vi.waitFor(() => {
      expect(screen.getByRole("combobox")).toHaveAttribute(
        "placeholder",
        "Chem 103",
      );
    });
    vi.unstubAllGlobals();
  });

  it("uses the single suggest call instead of three separate searches", async () => {
    const suggest = vi.fn(() =>
      Promise.resolve({
        courses: [algorithmsWithGrades],
        subjects: [],
        instructors: [],
        designations: [],
      }),
    );
    const searchCourses = vi.fn(() => Promise.resolve([]));
    const searchSubjects = vi.fn(() => Promise.resolve([]));
    const searchInstructors = vi.fn(() => Promise.resolve([]));

    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={{
          suggest,
          searchCourses,
          searchSubjects,
          searchInstructors,
        }}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "algorithms" },
    });
    await screen.findByRole("option", {
      name: /^COMP SCI 577 Introduction to Algorithms/,
    });

    expect(suggest).toHaveBeenCalledTimes(1);
    expect(searchCourses).not.toHaveBeenCalled();
    expect(searchSubjects).not.toHaveBeenCalled();
    expect(searchInstructors).not.toHaveBeenCalled();
  });

  it("closes suggestions on Escape without blurring the input and announces count", async () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={compSciNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithms])}
      />,
    );
    const input = screen.getByRole("combobox");
    input.focus();
    fireEvent.input(input, { target: { value: "algo" } });
    await screen.findByRole("option", { name: /Introduction to Algorithms/ });

    // The count waits for typing to settle before it is announced.
    await vi.waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "1 suggestion available",
      );
    });

    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(input);
  });

  it("keeps header dropdown open on mousedown inside results (such as dragging its scrollbar) and closes on outside pointerdown", async () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={compSciNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithms])}
      />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.input(input, { target: { value: "algo" } });
    await screen.findByRole("option", { name: /Introduction to Algorithms/ });

    const listbox = screen.getByRole("listbox");
    fireEvent.mouseDown(listbox);
    fireEvent.blur(input, { relatedTarget: null });
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(listbox).toBeVisible();

    fireEvent.mouseUp(listbox);
    fireEvent.pointerDown(document.body);
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(listbox).not.toBeVisible();
  });

  it("labels the preview timeframe and passes active timeframe to suggest", async () => {
    const suggest = vi.fn(() =>
      Promise.resolve({
        courses: [
          {
            ...algorithmsWithGrades,
            gradesTimeframe: "5y" as const,
          },
        ],
        subjects: [],
        instructors: [],
        designations: [],
      }),
    );
    const client = {
      suggest,
      searchCourses: vi.fn(() => Promise.resolve([])),
      searchInstructors: vi.fn(() => Promise.resolve([])),
      searchSubjects: vi.fn(() => Promise.resolve([])),
    };
    render(
      <SearchBox
        variant="hero"
        timeframe="5y"
        subjectNamesUrl={compSciNames}
        labels={searchBoxLabels}
        client={client}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "cs 577" },
    });
    const preview = await screen.findByRole("option", {
      name: /^COMP SCI 577 Introduction to Algorithms/,
    });
    expect(suggest).toHaveBeenCalledWith(
      "cs 577",
      expect.any(AbortSignal),
      undefined,
      "5y",
      { designations: false, majors: false },
    );
    expect(preview).toHaveTextContent("Last 5 yrs");
    expect(preview).toHaveTextContent("100 grades");
  });

  it("enters focus mode when text was typed into the hero box before hydration", async () => {
    const first = render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={compSciNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithms])}
      />,
    );
    const ssrHtml = first.container.innerHTML;
    first.unmount();

    const host = document.createElement("div");
    host.innerHTML = ssrHtml;
    document.body.append(host);
    try {
      const preInput =
        host.querySelector<HTMLInputElement>(".search-box-input");
      if (preInput === null) {
        throw new Error("Missing SSR search input.");
      }
      preInput.focus();
      preInput.value = "algo";

      hydrate(
        <SearchBox
          variant="hero"
          subjectNamesUrl={compSciNames}
          labels={searchBoxLabels}
          client={fakeApi([algorithms])}
        />,
        host,
      );

      await screen.findByRole("option", { name: /Introduction to Algorithms/ });
      expect(host.querySelector(".search-box-hero")).toHaveClass("is-focused");
    } finally {
      host.remove();
    }
  });

  it("enters focus mode on phones when the hero box was tapped before hydration", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(max-width: 767px)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const first = render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([])}
      />,
    );
    const ssrHtml = first.container.innerHTML;
    first.unmount();

    const host = document.createElement("div");
    host.innerHTML = ssrHtml;
    document.body.append(host);
    try {
      const preInput =
        host.querySelector<HTMLInputElement>(".search-box-input");
      preInput?.focus();

      hydrate(
        <SearchBox
          variant="hero"
          subjectNamesUrl={noSubjectNames}
          labels={searchBoxLabels}
          client={fakeApi([])}
        />,
        host,
      );

      await vi.waitFor(() => {
        expect(host.querySelector(".search-box-hero")).toHaveClass(
          "is-focused",
        );
      });
    } finally {
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});
