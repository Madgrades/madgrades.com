import type { Meta, StoryObj } from "@storybook/preact-vite";
import { OptionSelect } from "./option-select.tsx";
import "../../theme/global.css";

const choices = [
  { value: "", label: "All instructors" },
  { value: "1", label: "ANN SMITH", detail: "2019–2024", note: "3.50" },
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
          data-detail={o.detail}
          data-note={o.note}
        >
          {o.label}
        </option>
      ))}
    </select>
  );
}

const meta: Meta<typeof OptionSelect> = {
  component: OptionSelect,
  args: {
    name: "instructorId",
    label: "Instructors",
    noResults: "No results found.",
    children: <NativeSelect selected="" />,
  },
};
export default meta;

type Story = StoryObj<typeof OptionSelect>;

export const All: Story = {};
export const Chosen: Story = {
  args: { children: <NativeSelect selected="2" /> },
};
