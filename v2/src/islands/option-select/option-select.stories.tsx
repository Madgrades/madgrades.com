import type { Meta, StoryObj } from "@storybook/preact-vite";
import { OptionSelect } from "./option-select.tsx";
import "../../theme/global.css";

const meta: Meta<typeof OptionSelect> = {
  component: OptionSelect,
  args: {
    name: "instructorId",
    label: "Instructors",
    all: { value: "", label: "All instructors" },
    options: [
      { value: "1", label: "ANN SMITH", detail: "2019–2024", note: "3.50" },
      { value: "2", label: "ZED JONES", note: "2.98" },
    ],
    selected: "",
    noResults: "No results found.",
  },
};
export default meta;

type Story = StoryObj<typeof OptionSelect>;

export const All: Story = {};
export const Chosen: Story = { args: { selected: "2" } };
