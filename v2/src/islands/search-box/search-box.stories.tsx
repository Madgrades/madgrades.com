import type { Meta, StoryObj } from "@storybook/preact-vite";
import { algorithms, fakeApi, searchBoxLabels } from "./search-box.fixtures.ts";
import { SearchBox } from "./search-box.tsx";
import "../../theme/global.css";

const meta: Meta<typeof SearchBox> = {
  component: SearchBox,
  args: {
    variant: "header",
    subjects: { "266": "COMP SCI" },
    labels: searchBoxLabels,
    client: fakeApi([algorithms]),
  },
};
export default meta;

type Story = StoryObj<typeof SearchBox>;

export const Header: Story = {};
export const Hero: Story = {
  args: {
    variant: "hero",
    autoFocus: true,
    examples: ["COMP SCI 577", "Calculus"],
  },
};
export const NoResults: Story = { args: { client: fakeApi([]) } };
export const Unavailable: Story = { args: { client: fakeApi([], true) } };
export const Comparing: Story = { args: { compareWith: algorithms.id } };
