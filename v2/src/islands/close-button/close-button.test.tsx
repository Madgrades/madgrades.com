// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { CloseButton } from "./close-button.tsx";

describe("CloseButton (island)", () => {
  it("draws the shared x at its size, labelled, and calls back on a tap", () => {
    const onClick = vi.fn();
    const { getByRole } = render(
      <CloseButton size="chip" label="Remove CHEM 103" onClick={onClick} />,
    );
    const button = getByRole("button", { name: "Remove CHEM 103" });
    expect(button.className).toBe("close-button close-button-chip");
    expect(button.querySelector("svg")?.getAttribute("width")).toBe("14");
    expect(button.innerHTML).toContain('d="M6 6l12 12M18 6 6 18"');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
