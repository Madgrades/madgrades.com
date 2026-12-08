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
});
