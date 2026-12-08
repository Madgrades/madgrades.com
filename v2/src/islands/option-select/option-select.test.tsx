// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/preact";
import { matches, OptionSelect } from "./option-select.tsx";

// jsdom doesn't lay out, so it has no scrollIntoView.
Element.prototype.scrollIntoView = () => undefined;

const ann = { value: "1", label: "ANN SMITH", note: "3.50" };

const choices = [
  { value: "", label: "All instructors" },
  ann,
  { value: "2", label: "ZED JONES", note: "2.98" },
];

/** What option-select-native.astro renders on the server. */
function NativeSelect({ selected }: { selected: string }) {
  return (
    <select
      className="field-input"
      name="instructorId"
      aria-label="Instructors"
    >
      {choices.map((o) => (
        <option
          key={o.value}
          value={o.value}
          selected={o.value === selected}
          data-note={"note" in o ? o.note : undefined}
        >
          {o.label}
        </option>
      ))}
    </select>
  );
}

function renderInForm(selected: string) {
  const submitted: string[] = [];
  const result = render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitted.push(
          new URLSearchParams(
            new FormData(event.currentTarget) as unknown as Record<
              string,
              string
            >,
          ).toString(),
        );
      }}
    >
      <OptionSelect
        name="instructorId"
        label="Instructors"
        noResults="No results found."
      >
        <NativeSelect selected={selected} />
      </OptionSelect>
    </form>,
  );
  return { ...result, submitted };
}

describe("matches", () => {
  it("matches every typed word, in any order, ignoring case", () => {
    expect(matches(ann, "smith ann")).toBe(true);
    expect(matches(ann, "jones")).toBe(false);
  });
});

describe("OptionSelect", () => {
  it("reads its choices and the chosen one from the native select", async () => {
    renderInForm("1");
    const box = await screen.findByRole("combobox", { name: "Instructors" });
    expect(box).toHaveValue("ANN SMITH");
    fireEvent.focus(box);
    expect(screen.getByRole("option", { name: /ZED JONES/ })).toHaveTextContent(
      "2.98",
    );
  });

  it("filters as you type and submits the choice", async () => {
    const { submitted } = renderInForm("");
    const box = await screen.findByRole("combobox", { name: "Instructors" });
    fireEvent.focus(box);
    fireEvent.input(box, { target: { value: "zed" } });
    expect(screen.queryByRole("option", { name: /ANN SMITH/ })).toBeNull();
    fireEvent.mouseDown(screen.getByRole("option", { name: /ZED JONES/ }));
    await vi.waitFor(() => {
      expect(submitted).toEqual(["instructorId=2"]);
    });
  });

  it("picks with the keyboard and leaves All out of the URL", async () => {
    const { submitted } = renderInForm("1");
    const box = await screen.findByRole("combobox", { name: "Instructors" });
    expect(box).toHaveValue("ANN SMITH");
    fireEvent.focus(box);
    fireEvent.keyDown(box, { key: "ArrowUp" });
    fireEvent.keyDown(box, { key: "Enter" });
    await vi.waitFor(() => {
      expect(submitted).toEqual([""]);
    });
  });

  it("opens from the arrow beside the field", async () => {
    renderInForm("");
    const field = await screen.findByRole("combobox", { name: "Instructors" });
    const box = field.closest("label");
    if (box === null) {
      throw new Error("the field has no box");
    }
    fireEvent.click(box);
    expect(field).toHaveAttribute("aria-expanded", "true");
  });

  it("says when nothing matches", async () => {
    renderInForm("");
    const box = await screen.findByRole("combobox", { name: "Instructors" });
    fireEvent.focus(box);
    fireEvent.input(box, { target: { value: "nobody" } });
    expect(screen.getByText("No results found.")).toBeInTheDocument();
  });
});
