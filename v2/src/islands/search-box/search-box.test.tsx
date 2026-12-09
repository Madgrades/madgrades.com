// @vitest-environment jsdom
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

  it("is focused on load only when asked, as the home page's is", () => {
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
    expect(screen.getByRole("combobox")).toHaveAttribute("autofocus");
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([])}
      />,
      { container: container.appendChild(document.createElement("div")) },
    );
    expect(screen.getAllByRole("combobox")[1]).not.toHaveAttribute("autofocus");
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
    expect(option.querySelectorAll(".search-box-spark rect")).toHaveLength(7);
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
      name: "Introduction to Algorithms",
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

    const swapBtn = screen.getByRole("button", {
      name: "Preview grade distribution: Elementary Matrix and Linear Algebra",
    });
    fireEvent.click(swapBtn);
    expect(
      await screen.findByRole("option", {
        name: "Elementary Matrix and Linear Algebra",
      }),
    ).toHaveTextContent("MATH 340");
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
        name: "Introduction to Algorithms",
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
      await screen.findByRole("option", { name: "Introduction to Algorithms" }),
    ).toBeInTheDocument();
  });

  it("opens focus mode with quick picks on mobile hero tap and closes on Back", () => {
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
    expect(screen.getByText("Try a course")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(container.querySelector(".search-box")).not.toHaveClass(
      "is-focused",
    );
  });

  it("keeps the dropdown open with skeleton blocks while changing queries", async () => {
    let resolveSecond:
      ((courses: readonly (typeof algorithmsWithGrades)[]) => void) | undefined;
    let calls = 0;
    const api = fakeApi([algorithmsWithGrades]);
    const controlledApi = {
      ...api,
      searchCourses: (q: string, signal: AbortSignal) => {
        calls += 1;
        if (calls === 1) {
          return api.searchCourses(q, signal);
        }
        return new Promise<readonly (typeof algorithmsWithGrades)[]>(
          (resolve) => {
            resolveSecond = resolve;
          },
        );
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
      await screen.findByRole("option", { name: "Introduction to Algorithms" }),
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
    resolveSecond?.([algorithmsWithGrades]);
    expect(
      await screen.findByRole("option", { name: "Introduction to Algorithms" }),
    ).toBeInTheDocument();
  });

  it("does not swap the preview card on phone touch tap or focus, only via preview button or mouse hover", async () => {
    const secondCourse = {
      ...algorithmsWithGrades,
      id: "math-340",
      code: "gmup",
      number: "340",
      codes: ["MATH 340"],
      title: "Elementary Matrix and Linear Algebra",
    };
    let phone = true;
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: phone,
        media: "(max-width: 767px)",
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    try {
      render(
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
      expect(
        await screen.findByRole("option", {
          name: "Introduction to Algorithms",
        }),
      ).toHaveTextContent("COMP SCI 577");

      const secondary = screen.getByRole("option", {
        name: /Elementary Matrix and Linear Algebra/,
      });
      fireEvent.pointerEnter(secondary, { pointerType: "touch" });
      fireEvent.focus(secondary);
      expect(
        screen.getByRole("option", { name: "Introduction to Algorithms" }),
      ).toBeInTheDocument();

      phone = false;
      fireEvent.pointerEnter(secondary, { pointerType: "mouse" });
      expect(
        await screen.findByRole("option", {
          name: "Elementary Matrix and Linear Algebra",
        }),
      ).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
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
          name: "Introduction to Algorithms",
        }),
      ).toBeInTheDocument();

      fireEvent.blur(input, { relatedTarget: null });
      expect(
        screen.getByRole("option", { name: "Introduction to Algorithms" }),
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
});
