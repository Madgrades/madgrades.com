// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/preact";
import { EntitySelect } from "./entity-select.tsx";
import { fakeSubjectApi, subjectLabels } from "./entity-select.fixtures.ts";

describe("EntitySelect", () => {
  it("submits each chosen subject as a hidden field", async () => {
    const { container } = render(
      <EntitySelect
        kind="subject"
        name="subjects"
        selected={[]}
        labels={subjectLabels}
        client={fakeSubjectApi()}
      />,
    );
    fireEvent.input(screen.getByRole("combobox", { name: "Filter subjects" }), {
      target: { value: "comp" },
    });
    const option = await screen.findByRole("option", {
      name: "Computer Sciences",
    });
    fireEvent.mouseDown(option);
    expect(
      container.querySelector('input[type="hidden"][name="subjects"]'),
    ).toHaveAttribute("value", "266");
    expect(
      screen.getByRole("button", { name: "Remove Computer Sciences" }),
    ).toBeInTheDocument();
  });

  it("removes a choice with its button", () => {
    const { container } = render(
      <EntitySelect
        kind="subject"
        name="subjects"
        selected={[{ id: "266", label: "COMP SCI" }]}
        labels={subjectLabels}
        client={fakeSubjectApi()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove COMP SCI" }));
    expect(container.querySelector('input[type="hidden"]')).toBeNull();
  });
});
