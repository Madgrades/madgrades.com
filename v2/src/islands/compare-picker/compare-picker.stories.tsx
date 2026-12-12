import type { Meta, StoryObj } from "@storybook/preact-vite";
import { ComparePicker, type ComparePickerLabels } from "./compare-picker.tsx";

const labels: ComparePickerLabels = {
  searchLabel: "Search for a course to compare",
  searchPlaceholder: "Search courses (e.g. MATH 340, Algorithms)",
  hint: "Type a subject, number, or title to pick a course.",
  noResults: "No matching courses found.",
  unavailable: "Search is unavailable right now.",
  current: "Current",
  browseAll: "Browse all courses",
  gradeDistribution: "Grade distribution: {shares}",
};

const meta: Meta<typeof ComparePicker> = {
  title: "Islands/ComparePicker",
  component: ComparePicker,
  // On the site the overlay shell (OverlaySheet) draws the sheet around it.
  decorators: [
    (Story) => (
      <div style={{ display: "flex", height: "32rem", maxWidth: "560px" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ComparePicker>;

export const Open: Story = {
  args: {
    firstCourse: { code: "gxsj", title: "Introduction to Algorithms" },
    excludeCodes: ["gxsj"],
    defaultHeading: "Compare with COMP SCI 577",
    defaultFallbackHref: "/search?compareWith=gxsj",
    labels,
  },
};
