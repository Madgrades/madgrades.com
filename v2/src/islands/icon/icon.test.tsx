// @vitest-environment jsdom
import { render } from "@testing-library/preact";
import { describe, expect, it } from "vitest";
import { plusShape } from "../../ui/primitives/icon/icon-shapes.ts";
import { Icon } from "./icon.tsx";

describe("Icon", () => {
  it("draws the shape on the icon grid with the shared icon class", () => {
    const { container } = render(
      <Icon shape={plusShape} size={16} className="add" />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toBe("icon add");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg?.getAttribute("width")).toBe("16");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("stroke-width")).toBe("2");
    expect(svg?.getAttribute("stroke")).toBe("currentColor");
    expect(svg?.querySelector("path")?.getAttribute("d")).toBe(
      "M12 5v14M5 12h14",
    );
  });
});
