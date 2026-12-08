// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/preact";
import { algorithms, fakeApi, searchBoxLabels } from "./search-box.fixtures.ts";
import { SearchBox } from "./search-box.tsx";

describe("SearchBox", () => {
  it("is a GET form to /search that works before it hydrates", () => {
    render(
      <SearchBox
        variant="header"
        subjects={{}}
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
        subjects={{}}
        labels={searchBoxLabels}
        client={fakeApi([])}
      />,
    );
    expect(screen.getByRole("combobox")).toHaveAttribute("autofocus");
    render(
      <SearchBox
        variant="header"
        subjects={{}}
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
        subjects={{ "266": "COMP SCI" }}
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

  it("says when search is unavailable", async () => {
    render(
      <SearchBox
        variant="header"
        subjects={{}}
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
        subjects={{ "266": "COMP SCI" }}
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
});
