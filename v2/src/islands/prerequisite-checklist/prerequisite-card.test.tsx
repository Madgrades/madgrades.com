// @vitest-environment jsdom
import { render } from "@testing-library/preact";
import { describe, expect, it } from "vitest";
import { PrerequisiteCard } from "./prerequisite-card.tsx";

const card = {
  key: "course:abcd",
  listing: "INTER-LS 144",
  title: "Success in Your Math Course",
  href: "/courses/abcd/success",
  grades: {
    kind: "graded" as const,
    counts: { A: 40, AB: 10, B: 8, BC: 2, C: 2, D: 1, F: 1 },
  },
  barsLabel: "INTER-LS 144 grades: A 64%",
};

describe("PrerequisiteCard (island)", () => {
  it("shows the whole code as one, the status and same-time as plain lines, and the subject cards' spark", () => {
    const { container } = render(
      <PrerequisiteCard
        card={card}
        tick={undefined}
        aside="Can be taken at the same time"
        status={{ state: "met", text: "You'd meet the requisites" }}
      />,
    );
    expect(container.querySelector(".pq-code")?.textContent).toBe(
      "INTER-LS 144",
    );
    expect(container.querySelector(".pq-code span")).toBeNull();
    const aside = container.querySelector("[data-prereq-aside]");
    expect(aside?.textContent).toBe("Can be taken at the same time");
    expect(aside?.className).toBe("pq-status");
    // Not a badge beside the code any more.
    expect(container.querySelector(".pq-top .card-badge")).toBeNull();
    expect(container.querySelector("[data-prereq-status]")?.textContent).toBe(
      "✓ You'd meet the requisites",
    );
    const spark = container.querySelector("svg.grade-spark");
    expect(spark?.getAttribute("width")).toBe("60");
    expect(spark?.getAttribute("height")).toBe("28");
    expect(spark?.getAttribute("aria-label")).toBe(card.barsLabel);
  });
});
