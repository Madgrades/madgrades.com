// @vitest-environment jsdom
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

describe("SearchBox", () => {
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
    expect(option).toHaveTextContent("COMP SCI 577");
  });

  it("draws a grade sparkline when grades are provided and shows no GPA", async () => {
    render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithmsWithGrades])}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "algo" },
    });
    const option = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    expect(option).toHaveTextContent("COMP SCI 577");
    expect(option).toHaveTextContent("Fall 2025");
    expect(option.querySelectorAll(".search-box-spark rect")).toHaveLength(7);
    expect(option.textContent).not.toMatch(/\d\.\d\d/);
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
