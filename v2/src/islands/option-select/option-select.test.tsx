// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/preact";
import { matches, OptionSelect, readOptions } from "./option-select.tsx";

// jsdom doesn't lay out, so it has no scrollIntoView.
Element.prototype.scrollIntoView = () => undefined;

const ann = { value: "1", label: "ANN SMITH", note: "3.50" };

const choices = [
  { value: "", label: "All instructors" },
  ann,
  { value: "2", label: "ZED JONES", note: "2.98" },
];

/**
 * What option-select-native.astro renders on the server, as HTML, so
 * `selected` is the attribute the server writes.
 */
function NativeSelect({ selected }: { selected: string }) {
  const options = choices
    .map(
      (o) =>
        `<option value="${o.value}"${o.value === selected ? " selected" : ""}${
          "note" in o ? ` data-note="${o.note}"` : ""
        }>${o.label}</option>`,
    )
    .join("");
  return (
    <div
      dangerouslySetInnerHTML={{
        __html: `<select class="field-input" name="instructorId" aria-label="Instructors">${options}</select>`,
      }}
    />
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

  it("takes Escape for its open list, then closes the sheet around it", async () => {
    const { container } = renderInForm("");
    const sheet = document.createElement("dialog");
    sheet.id = "test-sheet";
    sheet.dataset.overlaySheet = "";
    sheet.setAttribute("open", "");
    // jsdom has no dialog methods.
    sheet.close = () => {
      sheet.removeAttribute("open");
    };
    const form = container.querySelector("form");
    if (form === null) {
      throw new Error("no form");
    }
    sheet.append(form);
    document.body.append(sheet);
    const box = await screen.findByRole("combobox", { name: "Instructors" });
    fireEvent.focus(box);
    expect(box).toHaveAttribute("aria-expanded", "true");

    expect(fireEvent.keyDown(box, { key: "Escape" })).toBe(false);
    expect(box).toHaveAttribute("aria-expanded", "false");
    expect(sheet.open).toBe(true);

    expect(fireEvent.keyDown(box, { key: "Escape" })).toBe(false);
    expect(sheet.open).toBe(false);
    sheet.remove();
  });

  it("keeps focus and label on Escape and excludes the listbox from Tab order", async () => {
    renderInForm("1");
    const box = await screen.findByRole("combobox", { name: "Instructors" });
    await act(() => {
      box.focus();
    });
    expect(box).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toHaveAttribute("tabindex", "-1");

    fireEvent.input(box, { target: { value: "zed" } });
    expect(fireEvent.keyDown(box, { key: "Escape" })).toBe(false);
    expect(box).toHaveAttribute("aria-expanded", "false");
    expect(box).toHaveValue("ANN SMITH");
    expect(document.activeElement).toBe(box);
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

  it("goes back to the rendered choice when its form resets", async () => {
    const { container } = renderInForm("1");
    const box = await screen.findByRole("combobox", { name: "Instructors" });
    fireEvent.focus(box);
    fireEvent.mouseDown(screen.getByRole("option", { name: /ZED JONES/ }));
    await vi.waitFor(() => {
      expect(box).toHaveValue("ZED JONES");
    });
    container.querySelector("form")?.reset();
    await vi.waitFor(() => {
      expect(box).toHaveValue("ANN SMITH");
    });
  });

  it("updates the hidden field without submitting when autoSubmit is false", async () => {
    const submitted: string[] = [];
    const { container } = render(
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
          name="from"
          label="From"
          noResults="No results found."
          autoSubmit={false}
        >
          <NativeSelect selected="1" />
        </OptionSelect>
      </form>,
    );
    const box = await screen.findByRole("combobox", { name: "From" });
    fireEvent.focus(box);
    fireEvent.mouseDown(screen.getByRole("option", { name: /ZED JONES/ }));
    await vi.waitFor(() => {
      expect(box).toHaveValue("ZED JONES");
    });
    expect(submitted).toEqual([]);
    const hidden = container.querySelector<HTMLInputElement>(
      'input[type="hidden"][name="from"]',
    );
    expect(hidden?.value).toBe("2");
  });
});

describe("readOptions", () => {
  it("takes the choice the server rendered, not a value restored over it", () => {
    const select = document.createElement("select");
    select.innerHTML =
      '<option value="">All</option><option value="1" selected>ANN</option><option value="2">ZED</option>';
    // As a browser restoring form state from an earlier visit would.
    select.value = "2";
    expect(readOptions(select).selected).toBe("1");
  });
});
