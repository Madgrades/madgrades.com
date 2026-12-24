// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/preact";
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

  it("opens on focus and says to start typing, as v1 did", () => {
    render(
      <EntitySelect
        kind="subject"
        name="subjects"
        selected={[]}
        labels={subjectLabels}
        client={fakeSubjectApi()}
      />,
    );
    const box = screen.getByRole("combobox", { name: "Filter subjects" });
    fireEvent.focus(box);
    expect(box).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toHaveAttribute("tabindex", "-1");
    expect(
      screen.getByText("Start typing to see results."),
    ).toBeInTheDocument();
  });

  it("goes back to the rendered choice when its form is reset", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const submit = vi.spyOn(form, "requestSubmit");
    const { container } = render(
      <EntitySelect
        kind="subject"
        name="subjects"
        selected={[{ id: "266", label: "COMP SCI" }]}
        labels={subjectLabels}
        client={fakeSubjectApi()}
      />,
      { container: form },
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove COMP SCI" }));
    expect(container.querySelector('input[name="subjects"]')).toBeNull();
    submit.mockClear();
    await act(() => {
      form.reset();
    });
    expect(container.querySelector('input[name="subjects"]')).toHaveValue(
      "266",
    );
    expect(submit).not.toHaveBeenCalled();
    form.remove();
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

  it("shows a spinner and skeleton rows immediately on keystroke, then the results", async () => {
    const { container } = render(
      <EntitySelect
        kind="subject"
        name="subjects"
        selected={[]}
        labels={subjectLabels}
        client={fakeSubjectApi()}
      />,
    );
    const combobox = screen.getByRole("combobox");
    fireEvent.input(combobox, {
      target: { value: "comp" },
    });
    expect(combobox).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector(".spinner")).not.toBeNull();
    expect(container.querySelectorAll(".entity-select-skel-row").length).toBe(
      3,
    );
    expect(container.querySelector(".picker-skel")).not.toBeNull();
    await screen.findByRole("option", { name: "Computer Sciences" });
    expect(container.querySelector(".spinner")).toBeNull();
    expect(container.querySelector(".entity-select-skel-row")).toBeNull();
  });

  it("clears spinner and skeleton rows immediately when edited back to empty", () => {
    const { container } = render(
      <EntitySelect
        kind="subject"
        name="subjects"
        selected={[]}
        labels={subjectLabels}
        client={fakeSubjectApi()}
      />,
    );
    const combobox = screen.getByRole("combobox");
    fireEvent.input(combobox, { target: { value: "comp" } });
    expect(container.querySelector(".spinner")).not.toBeNull();
    expect(container.querySelector(".entity-select-skel-row")).not.toBeNull();

    fireEvent.input(combobox, { target: { value: "" } });
    expect(container.querySelector(".spinner")).toBeNull();
    expect(container.querySelector(".entity-select-skel-row")).toBeNull();
    expect(
      screen.getByText("Start typing to see results."),
    ).toBeInTheDocument();
  });

  it("closes its list, then clears the text, then leaves Escape to the page", () => {
    render(
      <EntitySelect
        kind="subject"
        name="subjects"
        selected={[]}
        labels={subjectLabels}
        client={fakeSubjectApi()}
      />,
    );
    const box = screen.getByRole("combobox", { name: "Filter subjects" });
    fireEvent.input(box, { target: { value: "comp" } });
    expect(box).toHaveAttribute("aria-expanded", "true");

    expect(fireEvent.keyDown(box, { key: "Escape" })).toBe(false);
    expect(box).toHaveAttribute("aria-expanded", "false");
    expect(box).toHaveValue("comp");

    expect(fireEvent.keyDown(box, { key: "Escape" })).toBe(false);
    expect(box).toHaveValue("");

    // Outside a popup there is nothing to close: the key stays the page's.
    expect(fireEvent.keyDown(box, { key: "Escape" })).toBe(true);
  });

  it("does not reopen when Escape lands before its search returns", async () => {
    vi.useFakeTimers();
    try {
      render(
        <EntitySelect
          kind="subject"
          name="subjects"
          selected={[]}
          labels={subjectLabels}
          client={fakeSubjectApi()}
        />,
      );
      const box = screen.getByRole("combobox", { name: "Filter subjects" });
      fireEvent.input(box, { target: { value: "comp" } });
      fireEvent.keyDown(box, { key: "Escape" });
      await act(async () => {
        await vi.runAllTimersAsync();
      });
      expect(box).toHaveAttribute("aria-expanded", "false");
    } finally {
      vi.useRealTimers();
    }
  });
});
